"use strict";
// A small stateful Epicor: one set of libraries, directives and layers per
// server path (/pilot, /live), so two profiles can point at one process.
const http = require("http");

const BIG = "9007199254740993123"; // past 2^53: must survive a round trip
const code = c => JSON.stringify({ Code: c, Usings: "" });

function library(id, functions, extra = {}) {
    return {
        EfxLibrary: [{ LibraryID: id, OriginalID: id, Description: "d", Published: false, Frozen: false, Owner: "someone", SharedWithGroup: "Devs", AllowCustomCodeFunctions: true, DirectDBAccess: 2, Mode: 0, SysRevID: "BIG", RowMod: "", ...extra }],
        EfxFunction: Object.entries(functions).map(([f, c]) => ({ LibraryID: id, FunctionID: f, Kind: 2, Description: null, Body: typeof c === "string" ? code(c) : c.body, SysRevID: "BIG", RowMod: "" })),
        EfxFunctionSignature: [], EfxRefTable: [], EfxRefService: [], EfxRefAssembly: [], EfxRefLibrary: [],
        EfxLibraryMapping: [{ LibraryID: id, Company: "CPI01", Allowed: true, RowMod: "" }],
    };
}
const send = v => JSON.stringify(v).replace(/"BIG"/g, BIG);

function start() {
    const envs = {};
    const env = name => (envs[name] ||= { libs: {}, dirs: [], layers: {}, content: {}, calls: [], refuse: null });
    const server = http.createServer((req, res) => {
        let text = "";
        req.on("data", d => { text += d; });
        req.on("end", () => {
            const url = new URL(req.url, "http://x");
            const parts = url.pathname.split("/").filter(Boolean);
            const e = env(parts[0]);
            const method = parts[parts.length - 1];
            const body = text ? JSON.parse(text) : {};
            const reply = (v, status = 200) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(typeof v === "string" ? v : send(v)); };
            const fail = m => reply({ ErrorMessage: m }, 400);
            const service = parts[parts.length - 2];
            if (!/^Get|^Validate/.test(method)) e.calls.push(method);
            try { handle(); } catch (err) { console.error(err); fail(String(err.stack)); }

            function handle() {
                if (url.pathname.includes("/efx/")) {
                    if (parts.includes("Utilities")) return reply("", 404);
                    return reply({ ran: method, staging: url.pathname.includes("/staging/"), got: body });
                }
                if (service === "Ice.LIB.EfxLibraryDesignerSvc") return designer();
                if (service === "Ice.BO.BpMethodSvc") return bpm();
                if (service === "Ice.LIB.MetaFXSvc") return metafx();
                if (url.pathname.endsWith("DynamicQuerySvc/DynamicQueries")) return reply({ value: Number(url.searchParams.get("$skip")) ? [] : [{ QueryID: "CPI_Jobs", Description: "Jobs", Updatable: false }] });
                if (service === "Ice.BO.DynamicQuerySvc") return reply({ returnObj: { DynamicQuery: [{ QueryID: body.queryID, Description: "Jobs", IsShared: false, SysRevID: 1 }], QueryTable: [{ TableID: "JobHead" }] } });
                if (parts.includes("BaqSvc")) return reply({ value: [{ JobHead_JobNum: "1", got: url.search }] });
                return reply("", 404);
            }
            function designer() {
                const id = body.libraryId || body.libraryID;
                const l = e.libs[id];
                if (method === "GetLibraryList") return reply({ returnObj: { EfxLibraryList: [{ LibraryID: "Utilities", Published: false }, ...Object.values(e.libs).map(x => x.EfxLibrary[0])] } });
                if (method === "GetLibrary") return l ? reply({ returnObj: l }) : fail("Library is not available.");
                if (method === "GetDefaults") return reply({ returnObj: { EfxLibrary: [{ LibraryID: "@library", OriginalID: "@library", Description: null, Published: false, Frozen: false, AllowCustomCodeFunctions: false, DirectDBAccess: 0, SysRevID: 0, RowMod: "" }], EfxFunction: [{ FunctionID: "@function" }], EfxFunctionSignature: [] } });
                if (method === "PromoteToProduction" || method === "DemoteFromProduction") {
                    const on = method === "PromoteToProduction";
                    Object.assign(l.EfxLibrary[0], { Published: on, Frozen: on });
                    return reply({});
                }
                if (method === "UninstallLibrary") {
                    if (e.refuse === "uninstall") return reply({ returnObj: { BOUpdError: [{ ErrorText: "Not a package" }] } });
                    delete e.libs[id];
                    return reply({ returnObj: { BOUpdError: [] } });
                }
                if (method === "ApplyChangesWithDiagnostics") {
                    const ts = body.libraryTableset, row = ts.EfxLibrary[0], have = e.libs[row.LibraryID];
                    if (have && !text.includes(BIG)) return fail("SysRevID was rounded: row changed by another user");
                    if (row.RowMod === "D" && e.refuse !== "delete") { delete e.libs[row.LibraryID]; return reply({ returnObj: { diagnostics: null } }); }
                    if (have && have.EfxLibrary[0].Frozen) return reply({ returnObj: { diagnostics: [{ Severity: 2, Message: "Library is frozen" }] } });
                    if (text.includes("syntax oops")) return reply({ returnObj: { diagnostics: [{ Severity: 2, Code: "CS1002", Message: "; expected" }] } });
                    for (const k of Object.keys(ts)) if (Array.isArray(ts[k])) {
                        const key = r => (k === "EfxFunctionSignature" ? `${r.FunctionID}${r.ParameterID}` : null);
                        const changed = new Set(ts[k].filter(r => r.RowMod === "U" || r.RowMod === "D").map(key).filter(Boolean));
                        ts[k] = ts[k].filter(r => r.RowMod !== "D" && !(r.RowMod === "" && changed.has(key(r)))).map(r => ({ ...r, RowMod: "", SysRevID: "BIG" }));
                    }
                    if (row.RowMod === "A") Object.assign(ts.EfxLibrary[0], { Owner: "me" });
                    e.libs[row.LibraryID] = ts;
                    return reply({ returnObj: { diagnostics: [] } });
                }
                return reply("", 404);
            }
            function bpm() {
                const m = { BpMethodCode: "Erp.Country.Update", Source: "DB", SystemCode: "ERP", BusinessObject: "Country", Name: "Update", RowMod: "" };
                const ts = () => ({ BpMethod: [m], BpArgument: [{ BpArgumentName: "ttCountry", TypeInfo: "{}", Type: "@EFTABLE@", Direction: "INPUT-OUTPUT" }], BpDirective: e.dirs });
                if (method === "GetByIDBpMethod") return /^erp\.country\.update$/i.test(body.bpMethodCode) ? reply({ returnObj: ts() }) : fail("Record not found");
                if (method === "GetRowsEx") return reply({ returnObj: { BpMethod: [], BpDirective: [] } });
                if (method === "GetBpmDirectiveServicesTS") return reply({ returnObj: { BpDirectiveService: [] } });
                if (method === "GetDirectiveGroups") return reply({ returnObj: ["", "MOD 1"] });
                if (method === "GetNewBpDirectiveEx") return reply({ parameters: { ds: { ...body.ds, BpDirective: [...body.ds.BpDirective.map(d => ({ ...d, SysRevID: "BIG" })), { DirectiveID: "1935197e-c2c5-4c2c-9dc6-bbaffd4966fb", BpMethodCode: m.BpMethodCode, Source: "DB", DirectiveType: body.directiveType, Name: "", IsEnabled: false, DirectiveGroup: "", Body: null, SysRevID: 0, BitFlag: 0, RowMod: "A" }] } } });
                if (method === "ValidateCustomCode") {
                    e.lastCheck = { def: JSON.parse(body.functionDefinition), snippet: JSON.parse(body.codeSnippetWithScope) };
                    return reply({ returnObj: { diagnostics: e.lastCheck.snippet.Code.includes("oops") ? [{ Code: "CS0103", Message: "oops", Severity: 2, Span: { start: { line: 0, column: 0 } } }] : null } });
                }
                if (method === "Update") {
                    if (!text.includes(BIG) && e.dirs.length) return fail("SysRevID was rounded");
                    const rows = body.ds.BpDirective;
                    const changed = new Set(rows.filter(r => r.RowMod === "U").map(r => r.DirectiveID));
                    e.dirs = rows.filter(r => !(r.RowMod === "" && changed.has(r.DirectiveID))).map(r => ({ ...r, RowMod: "", SysRevID: "BIG" }));
                    return reply({ returnObj: null });
                }
                return reply("", 404);
            }
            function metafx() {
                const rq = body.request || {};
                if (method === "GetApplications") return reply({ returnObj: Object.keys(e.layers).map(id => ({ Id: id, Type: "view", SubType: "Apps", Layers: e.layers[id] })) });
                if (method === "GetLayers") return reply({ returnObj: e.layers[rq.ViewId] || [] });
                if (method === "GetApp") {
                    const g = JSON.parse(url.searchParams.get("request")), name = g.properties.layers[0] || "";
                    return reply({ returnObj: e.content[`${g.id}/${name}`] || null });
                }
                if (method === "SaveApp" || method === "PublishApp") {
                    const info = rq.layerInfo, name = info.LayerName, list = (e.layers[rq.id] ||= []);
                    let row = list.find(r => r.LayerName === name);
                    if (!row) { if (!info.IsNew) return fail("no such layer"); list.push(row = { ...info, TypeCode: "KNTCCustLayer" }); }
                    row.WIP = row.HasDraftContent = method === "SaveApp";
                    e.content[`${rq.id}/${name}`] = { Layout: rq.layout, Events: rq.events, DataViews: rq.dataviews, Pages: rq.pages, Rules: rq.rules, ToolBar: rq.tools, Orphans: rq.orphans };
                    return reply({ returnObj: {} });
                }
                return reply("", 404);
            }
        });
    });
    return new Promise(ok => server.listen(0, "127.0.0.1", () => ok({ env, url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })));
}
module.exports = { start, library, code, BIG };
