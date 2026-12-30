"use strict";
// The real extension (activated against a stand-in vscode) and the real MCP
// server code, talking through request files to a fake Epicor.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { start, library } = require("./support/fakeEpicor");
const { install } = require("./support/fakeVscode");

const home = fs.mkdtempSync(path.join(os.tmpdir(), "efx-test-"));
os.homedir = () => home;
process.env.EFX_BRIDGE_FILE = path.join(home, ".efx-manager", "bridge.json");
process.env.EFX_MCP_NO_AUTOSTART = "1";
for (const k of ["log", "error"]) { const real = console[k]; console[k] = (...a) => (process.env.EFX_TEST_LOG ? real(...a) : undefined); }

const ALLOW = Object.fromEntries(require("../src/permissions").ACTIONS.map(a => [a.key, "allow"]));
let epicor, vs, mcp, settings, pilot, live;
const root = () => path.join(home, "store", "Pilot");

// One tool call the way Claude makes it.
async function call(name, args = {}, profile = "Pilot") {
    const t = mcp.TOOLS.find(x => x.name === name);
    assert.ok(t, `no tool ${name}`);
    for (const k of Object.keys(args)) assert.ok(k in t.inputSchema.properties, `${name} doesn't declare ${k}`);
    for (const k of t.inputSchema.required) if (k !== "profile") assert.ok(k in args, `${name} needs ${k}`);
    return mcp.callExtension(t, { profile, ...args });
}
async function ok(name, args) {
    const r = await call(name, args);
    assert.ok(r.ok, `${name}: ${JSON.stringify(r).slice(0, 900)}`);
    return r.result;
}
function permit(changes = {}, profile = "Pilot") {
    settings.profiles.find(p => p.name === profile).permissions = { ...ALLOW, ...changes };
}

test.before(async () => {
    epicor = await start();
    pilot = epicor.env("pilot"); live = epicor.env("live");
    const p = name => ({ name, serverUrl: `${epicor.url}/${name.toLowerCase()}`, username: "me", companies: ["CPI01"], permissions: { ...ALLOW } });
    settings = { storageLocation: path.join(home, "store"), profiles: [p("Pilot"), p("Live")], activeProfile: "Pilot", activeCompany: "CPI01" };
    const secrets = {};
    for (const n of ["Pilot", "Live"]) secrets[`efx.profile.${n}.password`] = "x";
    vs = install(settings, secrets, path.join(home, "global"));
    const ext = require(process.env.EFX_BUILT ? "../out/extension.js" : "../src/extension.js");
    await ext.activate(vs.context);
    mcp = require(process.env.EFX_BUILT ? "../mcp/dist/server/index.js" : "../mcp/server.js");
    const until = Date.now() + 5000;
    while (!fs.existsSync(process.env.EFX_BRIDGE_FILE) && Date.now() < until) await new Promise(r => setTimeout(r, 50));
});
test.after(() => { epicor.close(); fs.rmSync(home, { recursive: true, force: true }); setTimeout(() => process.exit(), 200); });
test.beforeEach(() => {
    for (const e of [pilot, live]) Object.assign(e, { libs: {}, dirs: [], layers: {}, content: {}, calls: [], refuse: null });
    permit(); permit({}, "Live");
    vs.answer = "Allow"; vs.asked.length = 0;
    fs.rmSync(path.join(root(), "Libraries"), { recursive: true, force: true });
});

test("every extension op has a tool and every tool has an op", () => {
    const ops = require("../src/claudeOps").buildOps({});
    const tools = mcp.TOOLS.map(t => t.op || t.name);
    assert.deepStrictEqual(Object.keys(ops).sort(), [...tools].sort());
    for (const t of mcp.TOOLS) if (!/^live_/.test(t.name)) assert.ok(new RegExp(`\\b${t.name}\\b`).test(mcp.INSTRUCTIONS), `${t.name} isn't in the instructions`);
    assert.ok(Buffer.byteLength(mcp.INSTRUCTIONS) <= 2048, "clients cut long instructions off");
    const words = JSON.stringify(mcp.TOOLS);
    assert.doesNotMatch(words, /risky|allowDemote|needsDemote|ask the user first|claude access/i);
});

test("permissions: allow runs, ask asks once, disallow refuses, no is no", async () => {
    pilot.libs.Lib = library("Lib", { A: "a();" });
    await ok("get_library", { library: "Lib" });
    assert.strictEqual(vs.asked.filter(a => a.modal).length, 0);
    permit({ delete: "ask", promote: "ask" });
    pilot.libs.Lib.EfxLibrary[0].Published = pilot.libs.Lib.EfxLibrary[0].Frozen = true;
    vs.answer = "No";
    let r = await call("delete_function", { library: "Lib", function: "A" });
    assert.match(r.error, /said no/);
    assert.strictEqual(vs.asked.filter(a => a.modal).length, 1, "one question for both switches");
    assert.match(vs.asked[0].detail, /Lib is promoted/);
    assert.deepStrictEqual(pilot.calls, []);
    vs.answer = "Allow";
    await ok("delete_function", { library: "Lib", function: "A" });
    assert.deepStrictEqual(pilot.calls, ["DemoteFromProduction", "ApplyChangesWithDiagnostics", "PromoteToProduction"]);
    permit({ promote: "disallow" });
    r = await call("save_signatures", { library: "Lib", function: "A", signatures: [] });
    assert.match(r.error, /Promote \/ demote is turned off for Pilot/);
    permit({ read: "disallow" }, "Live");
    r = await call("sync_library", { from: "Live", library: "Lib" });
    assert.match(r.error, /Read and pull is turned off for Live/);
    r = await call("update_profile", { name: "Pilot", autoPush: false });
    assert.ok(r.ok);
    assert.deepStrictEqual(settings.profiles[0].permissions.promote, "disallow", "a profile edit keeps the switches");
});

test("pull, check, push; refuse when Epicor moved on; delete takes the local file", async () => {
    pilot.libs.Lib = library("Lib", { A: "a();", B: "b();" });
    await ok("pull", { library: "Lib" });
    const file = path.join(root(), "Libraries", "Lib", "A.cs");
    assert.match((await ok("check_function", { library: "Lib", function: "A" })).summary, /compiles/);
    assert.strictEqual(pilot.lastCheck.def.FunctionKind, 3);
    assert.strictEqual(pilot.lastCheck.def.EfxLibrary.EfxFunction[1].Body, "", "siblings go without code");
    const bad = await ok("check_function", { library: "Lib", function: "A", code: "oops" });
    assert.deepStrictEqual([bad.errors, bad.diagnostics[0].line], [1, 1]);

    fs.appendFileSync(file, "\nmine();");
    pilot.libs.Lib.EfxFunction[0].Body = require("./support/fakeEpicor").code("theirs();");
    let r = await call("push_functions", { functions: [{ library: "Lib", function: "A" }] });
    assert.ok(!r.ok && /Changed in Epicor since/.test(JSON.stringify(r)), JSON.stringify(r));
    permit({ overwrite: "disallow" });
    r = await call("push_functions", { functions: [{ library: "Lib", function: "A" }], force: true });
    assert.match(r.error, /Overwrite newer Epicor changes is turned off/);
    permit();
    await ok("push_functions", { functions: [{ library: "Lib", function: "A" }], force: true });
    assert.match(pilot.libs.Lib.EfxFunction[0].Body, /mine\(\)/);
    // A push is a new starting point: the next one goes straight through.
    fs.appendFileSync(file, "\nmore();");
    await ok("push_functions", { functions: [{ library: "Lib", function: "A" }] });

    const p = await ok("push_code", { library: "Lib", functions: [{ function: "A", code: "x();" }, { function: "B", code: "y();" }] });
    assert.match(p.summary, /saved 2/);
    r = await call("push_code", { library: "Lib", functions: [{ function: "A", code: "syntax oops" }] });
    assert.ok(!r.ok && /CS1002/.test(r.result.errors[0]));
    const d = await ok("delete_function", { library: "Lib", function: "A" });
    assert.strictEqual(d.localFile, "moved to backupFolder");
    assert.ok(!fs.existsSync(file) && fs.existsSync(path.join(d.backupFolder, "Lib", "A.cs")));
});

test("sync a library, preview first, then undo it from the snapshot", async () => {
    live.libs.Lib = library("Lib", { Get: "Db.Part.First(); ThisLib.Help();", Help: "h();", Other: "o();" });
    live.libs.Lib.EfxRefTable = [{ LibraryID: "Lib", TableID: "ERP.Part", Updatable: true, RowMod: "" }, { LibraryID: "Lib", TableID: "ERP.Customer", Updatable: false, RowMod: "" }];
    live.libs.Lib.EfxFunctionSignature = [{ LibraryID: "Lib", FunctionID: "Get", ArgumentName: "p", DataType: "System.String", Response: false, Order: 0, ParameterID: 1, Optional: false, DefaultValue: null, SysRevID: "BIG", RowMod: "" }];
    const pre = await ok("sync_library", { from: "Live", library: "Lib", preview: true });
    assert.strictEqual(pre.changes[0], "Create library Lib");
    assert.deepStrictEqual(pilot.calls, [], "a preview writes nothing");
    const some = await ok("sync_library", { from: "Live", library: "Lib", functions: ["Get"] });
    assert.ok(some.verified, JSON.stringify(some));
    assert.deepStrictEqual(pilot.libs.Lib.EfxFunction.map(f => f.FunctionID).sort(), ["Get", "Help"]);
    assert.deepStrictEqual(pilot.libs.Lib.EfxRefTable.map(t => t.TableID), ["ERP.Part"]);
    assert.strictEqual(pilot.libs.Lib.EfxFunctionSignature[0].ArgumentName, "p");
    Object.assign(pilot.libs.Lib.EfxLibrary[0], { Published: true, Frozen: true });
    pilot.calls.length = 0;
    const all = await ok("sync_library", { from: "Live", library: "Lib" });
    assert.deepStrictEqual(pilot.calls, ["DemoteFromProduction", "ApplyChangesWithDiagnostics", "PromoteToProduction"]);
    assert.strictEqual(pilot.libs.Lib.EfxFunction.length, 3);
    assert.match((await ok("sync_library", { from: "Live", library: "Lib" })).summary, /already matches/);
    await ok("restore_library", { file: all.snapshot });
    assert.strictEqual(pilot.libs.Lib.EfxFunction.length, 2);
    // Something it needs isn't here: say so, touch nothing.
    live.libs.Lib.EfxRefLibrary = [{ LibraryID: "Lib", LibraryRef: "Mail", Mode: 0, RowMod: "" }];
    const r = await call("sync_library", { from: "Live", library: "Lib" });
    assert.ok(!r.ok && /uses Mail/.test(r.result.summary));
    live.libs.Lib.EfxFunction[1].Body = require("./support/fakeEpicor").code("newer();");
    const a = await ok("apply_function", { from: "Live", library: "Lib", function: "Help" });
    assert.ok(a.verified && /newer/.test(pilot.libs.Lib.EfxFunction.find(f => f.FunctionID === "Help").Body));
});

test("rebuild a frozen library, and what's left when a step fails", async () => {
    const frozen = () => { pilot.libs = { Lib: library("Lib", { A: "a();" }, { Frozen: true, Owner: "carlos" }) }; pilot.calls.length = 0; };
    frozen();
    let r = await call("save_signatures", { library: "Lib", function: "A", signatures: [] });
    assert.match(r.error, /rebuild_library fixes that/);
    const pre = await ok("rebuild_library", { library: "Lib", preview: true });
    assert.ok(pre.steps.length > 4 && !pilot.calls.length);
    for (const refuse of [null, "uninstall"]) {
        frozen(); pilot.refuse = refuse;
        const o = await ok("rebuild_library", { library: "Lib" });
        assert.match(o.summary, /matches the old one, and it's promoted.*carlos/);
        assert.deepStrictEqual(Object.keys(pilot.libs), ["Lib"]);
        const l = pilot.libs.Lib;
        assert.deepStrictEqual([l.EfxLibrary[0].Published, l.EfxLibrary[0].SharedWithGroup, l.EfxLibraryMapping[0].Company, l.EfxFunction.length], [true, "Devs", "CPI01", 1]);
        assert.ok(fs.existsSync(o.snapshot));
    }
    frozen();
    pilot.libs.Lib.EfxFunction[0].Body = require("./support/fakeEpicor").code("syntax oops");
    r = await call("rebuild_library", { library: "Lib" });
    assert.ok(!r.ok && /wasn't touched.*CS1002/.test(r.result.summary), JSON.stringify(r));
    assert.deepStrictEqual(Object.keys(pilot.libs), ["Lib"]);
    pilot.refuse = null;
    r = await call("delete_library", { library: "Lib" });
    assert.ok(r.ok && !pilot.libs.Lib);
});

test("directives: create, check, pull, push, flow; Kinetic's JSON format too", async () => {
    const BIG = "BIG";
    pilot.dirs = [{ DirectiveID: "old", BpMethodCode: "Erp.Country.Update", Source: "DB", DirectiveType: 0, Name: "Old", IsEnabled: true, DirectiveGroup: "", BitFlag: 0, SysRevID: BIG, RowMod: "",
        Body: '{"$type":"X","Version":3,"Nodes":{"$type":"L","$values":[{"$type":"S","Id":1,"DisplayName":"Go","Action":{"$type":"Ice.CustomCodeAction, Ice","Code":"old();"}}]},"Links":{"$type":"K","StartNodeId":1,"NextNodes":{"$type":"D","1":null}}}' }];
    const make = { source: "DB", method: "erp.country.update", type: "InTran", name: "Temp test", group: "MOD 1" };
    let r = await call("new_directive", { ...make, code: "oops" });
    assert.ok(!r.ok && !r.result.saved && pilot.dirs.length === 1);
    const n = await ok("new_directive", { ...make, code: "if (a < b)\n  go();" });
    assert.ok(n.verified && !n.enabled, JSON.stringify(n));
    assert.strictEqual(pilot.lastCheck.def.FunctionKind, 2);
    r = await call("new_directive", { ...make, code: "x();" });
    assert.match(r.error, /already has/);
    assert.deepStrictEqual((await ok("list_directive_groups")).groups, ["MOD 1"]);

    const pulled = await ok("pull_directive", { source: "DB", method: "Erp.Country.Update", directiveId: "old", overwrite: true });
    const file = path.join(root(), pulled.relative);
    assert.match(fs.readFileSync(file, "utf-8"), /old\(\);$/);
    fs.writeFileSync(file, fs.readFileSync(file, "utf-8").replace("old();", "fresh();"));
    assert.strictEqual((await ok("validate_directive", { file: pulled.relative })).checked, true);
    await ok("push_directives", { files: [pulled.relative] });
    assert.ok(pilot.dirs[0].Body.startsWith('{"$type":"X"') && pilot.dirs[0].Body.includes("fresh();"));

    const target = { source: "DB", method: "Erp.Country.Update", directiveId: "old" };
    const f = await ok("get_flow", { ...target, overwrite: true });
    const w = path.join(root(), f.codeWidgets[0].file);
    fs.writeFileSync(w, fs.readFileSync(w, "utf-8").replace("fresh();", "widget();"));
    const pw = await ok("push_widgets", { files: [f.codeWidgets[0].file] });
    assert.match(pw.summary, /pushed 1 of 1/);
    assert.ok(pilot.dirs[0].Body.includes("widget();"));
    const field = f.editable[0].fields.find(x => x.label === "DisplayName");
    r = await call("edit_flow", { ...target, version: f.version, edits: [{ node: "1", key: field.key, value: "Renamed" }] });
    assert.match(r.error, /changed since get_flow/);
    const again = await ok("get_flow", target);
    const e = await ok("edit_flow", { ...target, version: again.version, edits: [{ node: "1", key: field.key, value: "Renamed" }] });
    assert.ok(e.verified && pilot.dirs[0].Body.includes('"DisplayName":"Renamed"'));

    live.dirs = JSON.parse(JSON.stringify(pilot.dirs));
    live.dirs[0].Body = live.dirs[0].Body.replace("widget();", "fromlive();");
    const a = await ok("apply_directive", { from: "Live", source: "DB", method: "Erp.Country.Update", fromDirectiveId: "old", directiveId: "old" });
    assert.ok(a.verified && pilot.dirs[0].Body.includes("fromlive();"));
});

test("widget functions: read the flow, push one widget through a promoted library", async () => {
    const xaml = '<DirectiveDefinition2 xmlns="d" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"><DirectiveDefinition2.StartNode><DirectiveStep x:Name="s1"><DirectiveStep.Action><CustomCodeAction Code="one();" /></DirectiveStep.Action><DirectiveStep.Next><DirectiveStep x:Name="s2"><DirectiveStep.Action><CustomCodeAction Code="two();" /></DirectiveStep.Action></DirectiveStep></DirectiveStep.Next></DirectiveStep></DirectiveDefinition2.StartNode></DirectiveDefinition2>';
    pilot.libs.Lib = library("Lib", { W: { body: xaml } }, { Published: true, Frozen: true });
    const f = await ok("get_flow", { library: "Lib", function: "W" });
    assert.strictEqual(f.codeWidgets.length, 2);
    const w = path.join(root(), f.codeWidgets[1].file);
    fs.writeFileSync(w, fs.readFileSync(w, "utf-8").replace("two();", "2();\nthree();"));
    const p = await ok("push_widgets", { files: [f.codeWidgets[1].file] });
    assert.deepStrictEqual([p.demoted, pilot.libs.Lib.EfxLibrary[0].Published], [["Lib"], true]);
    const after = await ok("get_flow", { library: "Lib", function: "W" });
    assert.match(after.flow, /one\(\);[\s\S]*2\(\);\n.*three\(\);/);
    assert.match((await ok("check_function", { library: "Lib", function: "W" })).summary, /not checked/);
});

test("layers: V layers and PUBLISH each keep their own company", async () => {
    const app = "Erp.UI.X", L = (LayerName, Company) => ({ LayerName, TypeCode: "KNTCCustLayer", Company });
    pilot.layers = { [app]: [L("PUBLISH", "T_12345")], "Erp.UI.Y": [L("V1", "CPI01"), L("PUBLISH", "T_12345")], "Erp.UI.Z": [L("PUBLISH", "T_12345")] };
    const c = { Layout: { name: "X", viewType: "Apps", components: [] }, Events: [] };
    pilot.content = { [`${app}/`]: c, [`${app}/PUBLISH`]: c, "Erp.UI.N/": c };
    pilot.layers["Erp.UI.N"] = [];
    assert.strictEqual((await ok("new_layer", { app, name: "V1_2272_20260511_EA" })).company, "CPI01");
    assert.strictEqual((await ok("rev_layer", { app, from: "PUBLISH", name: "V2_2272_20260511_EA" })).company, "CPI01");
    assert.strictEqual((await ok("new_layer", { app: "Erp.UI.N", name: "PUBLISH" })).company, "T_12345");
    assert.deepStrictEqual(pilot.layers[app].map(l => l.Company), ["T_12345", "CPI01", "CPI01"]);
});

test("layers: PUBLISH gets the profile's All Companies tenant ID", async () => {
    const app = "Erp.UI.X", c = { Layout: { name: "X", viewType: "Apps", components: [] }, Events: [] };
    pilot.layers = { [app]: [] };
    pilot.content = { [`${app}/`]: c };
    assert.match((await call("update_profile", { name: "Pilot", allCompaniesId: "T_1, T_2" })).error, /one ID/);
    assert.strictEqual((await ok("update_profile", { name: "Pilot", allCompaniesId: "T_9" })).profile.allCompaniesId, "T_9");
    assert.strictEqual((await ok("new_layer", { app, name: "PUBLISH" })).company, "T_9");
    const v = (await ok("rev_layer", { app, from: "PUBLISH", name: "V1_2272_20260511_EA" })).company;
    assert.ok(v && v !== "T_9", "V layers never get the tenant ID");
    assert.ok(!("allCompaniesId" in (await ok("update_profile", { name: "Pilot", allCompaniesId: "" })).profile));
});

test("layers: first one, revision, draft copy, compare, publish", async () => {
    const app = "Erp.UI.X", c = n => ({ Layout: { name: "X", viewType: "Apps", components: [{ id: n, sourceTypeId: "label" }] }, Events: [{ id: "e", mode: "A" }] });
    for (const e of [pilot, live]) {
        e.layers = { [app]: [], "Erp.UI.Y": [{ LayerName: "V1", TypeCode: "KNTCCustLayer", Company: "T_12345" }] };
        e.content = { [`${app}/`]: c("base") };
    }
    const n = await ok("new_layer", { app, name: "V01_2272_20260511_EA" });
    assert.ok(n.verified && n.company === "T_12345", JSON.stringify(n));
    const r = await ok("rev_layer", { app, from: "V01_2272_20260511_EA" });
    assert.match(r.layer, /^V02_2272_\d{8}_EA$/);
    assert.ok(pilot.layers[app].every(l => l.WIP), "both are drafts");
    const p = await ok("publish_layer", { app, layer: r.layer });
    assert.ok(p.verified && !pilot.layers[app][1].WIP);
    assert.match((await call("publish_layer", { app, layer: r.layer })).error, /no draft/);
    live.layers[app] = [{ LayerName: r.layer, TypeCode: "KNTCCustLayer", Company: "T_12345" }];
    live.content[`${app}/${r.layer}`] = c("live");
    const cmp = await ok("compare_layers", { other: "Live", app, layer: r.layer });
    assert.ok(cmp.sections.some(s => s.name === "Layout"));
    assert.ok((await ok("compare_layers", { other: "Live" })).apps.length === 1);
    const a = await ok("apply_layer", { from: "Live", app, fromLayer: r.layer });
    assert.ok(a.verified && pilot.content[`${app}/${r.layer}`].Layout.components[0].id === "live");
    assert.strictEqual((await ok("list_layers")).count, 2);
    permit({ publish: "disallow" });
    assert.match((await call("publish_layer", { app, layer: r.layer })).error, /Publish layers is turned off/);
});

test("BAQs, execute and profiles", async () => {
    pilot.libs.Lib = library("Lib", { A: "a();" });
    assert.strictEqual((await ok("list_baqs", { filter: "job" })).baqs[0].baq, "CPI_Jobs");
    const d = (await ok("get_baq", { baq: "CPI_Jobs" })).definition;
    assert.deepStrictEqual(d.DynamicQuery, [{ QueryID: "CPI_Jobs", Description: "Jobs" }]);
    const rows = await ok("run_baq", { baq: "CPI_Jobs", params: { Job: "A&B" }, top: 5 });
    assert.match(rows.rows[0].got, /top=5&Job=A%26B/);
    assert.strictEqual((await ok("execute_function", { library: "Lib", function: "A", params: { x: 1 } })).staging, true);
    const s = await ok("status");
    assert.strictEqual(s.permissions.push, "allow");
    const r = await mcp.callExtension(mcp.TOOLS.find(t => t.name === "update_profile"), { profile: "Pilot", name: "Pilot", serverUrl: "https://elsewhere" });
    assert.match(r.error, /server URL can only be changed in VS Code/);
    await ok("switch_profile", { target: "Live" });
    await call("switch_profile", { target: "Pilot" }, "Live");
});
