"use strict";
// Bridge operations for whole libraries, checks, widget flows, BPM creation,
// BAQs and layer revisions. Added to claudeOps' table; `h` is its helpers.

const fs = require("fs");
const path = require("path");
const transfer = require("./libraryTransfer");
const flow = require("./flow");
const efxBody = require("./efxBody");
const bigJson = require("./bigJson");
const layerContent = require("./layerContent");
const compareLayers = require("./compareLayers");
const { EpicorClient } = require("./epicorClient");
const { BpmClient, directiveTypeLabel, definitionFor, customCodeBody, typeFromName } = require("./bpmClient");
const { KineticMetaFXClient } = require("./kineticLayerClient");

const COPY = "TempRebuild"; // the trial copy a rebuild makes first
const MAX_TEXT = 200000;

function capped(value) {
    const t = JSON.stringify(value);
    return t && t.length > MAX_TEXT ? { truncated: true, preview: t.slice(0, MAX_TEXT) } : value;
}
// What a BAQ tableset is mostly made of: empty values and row bookkeeping.
function compact(v) {
    if (v === null || v === undefined || v === false || v === 0 || (typeof v === "string" && !v.trim())) return undefined;
    if (Array.isArray(v)) { const a = v.map(compact).filter(x => x !== undefined); return a.length ? a : undefined; }
    if (typeof v === "object") {
        const o = {};
        for (const [k, x] of Object.entries(v)) {
            if (["SysRevID", "SysRowID", "RowMod", "BitFlag"].includes(k)) continue;
            const c = compact(x);
            if (c !== undefined) o[k] = c;
        }
        return Object.keys(o).length ? o : undefined;
    }
    return v;
}

function addOps(ops, h) {
    const { api, client, bpm, str, idArg, segArg, bpmSourceArg, backupPath, profileRoot, resolveInRoot, relToRoot, dirtyConflict, DIRTY_MSG, metafx } = h;
    const libArg = args => [args.library].filter(Boolean).map(String);

    async function refreshLibrary(...ids) {
        for (const id of ids) { api.treeProvider().invalidateCache(id); api.pulledTablesets.delete(id); }
        api.clearSearchCache();
        try { await api.treeProvider().refresh(); } catch { /* the tree is a view, not the result */ }
    }
    async function listed(id) {
        const libs = await client().getLibraryList();
        if (!libs.length) throw new Error("Epicor returned an empty library list");
        return libs.some(l => l.LibraryID.toLowerCase() === id.toLowerCase());
    }
    function saveSnapshot(ctx, id, ts) {
        const file = backupPath(ctx, "Libraries", `${id}.json`);
        fs.writeFileSync(file, bigJson.stringify(ts), "utf-8");
        return file;
    }

    // ───────────────────────────── code checks ─────────────────────────────

    ops.check_function = {
        action: "read",
        async run(args) {
            const libraryId = idArg(args, "library"), functionId = idArg(args, "function");
            const ts = await client().getLibrary(libraryId);
            const row = ts && transfer.functionRow(ts, functionId);
            if (!row) throw new Error(`${libraryId}.${functionId} not found`);
            const d = efxBody.describeBody(row.Body);
            if (d.kind === "flow" || d.unparsedFlow) return { ok: true, checked: false, summary: "not checked: it's a widget flow, which Epicor compiles on save" };
            let code = args.code, offset = 0, file = null;
            if (typeof code !== "string") {
                file = path.join(h.efxDir(), libraryId, `${functionId}.cs`);
                if (!fs.existsSync(file)) throw new Error(`No local file for ${libraryId}.${functionId}. Pull it, or pass code`);
                const s = api.stripGeneratedHeaderInfo(fs.readFileSync(file, "utf-8"));
                code = s.content; offset = s.lineOffset;
            }
            // Sibling signatures and references matter to the compiler, their code doesn't.
            const lib = { ...ts, EfxFunction: ts.EfxFunction.map(f => (f.FunctionID === functionId ? f : { ...f, Body: "" })) };
            const diagnostics = (await bpm().checkSnippet(code, { FunctionKind: 3, SupportsAdvancedFeatures: true, EfxLibrary: lib, EfxCurrentFunctionId: functionId }))
                .map(x => ({ ...x, line: x.line == null ? null : x.line + offset }));
            const errors = diagnostics.filter(x => x.severity === "error").length;
            return { ok: true, checked: true, errors, diagnostics, ...(file ? { file } : {}), summary: `${libraryId}.${functionId}: ${errors ? `${errors} error(s)` : "compiles"}` };
        },
    };

    ops.validate_directive = {
        action: "read",
        async run(args) {
            const abs = resolveInRoot(str(args, "file"), ["BPM", path.join("Widgets", "BPM")]);
            if (!fs.existsSync(abs)) throw new Error("File not found. Pull the directive first");
            const m = await api.resolveMapping(abs);
            if (!m || !m.isBpm) throw new Error("Not a pulled BPM directive file");
            const source = m.source || "BO";
            const def = source === "DQ" ? null : definitionFor(source, await bpm().getBpmMethod(source, m.bpmMethodCode), m.directiveId);
            if (!def) return { ok: true, checked: false, summary: source === "DQ" ? "not checked: Epicor can't check updatable BAQ directives" : "not checked: Epicor didn't describe this method or table" };
            const s = api.stripGeneratedHeaderInfo(fs.readFileSync(abs, "utf-8"));
            const diagnostics = (await bpm().checkSnippet(s.content, def, /-c\d+$/.test(m.nodeId || "")))
                .map(x => ({ ...x, line: x.line == null ? null : x.line + s.lineOffset }));
            const errors = diagnostics.filter(x => x.severity === "error").length;
            return { ok: true, checked: true, errors, diagnostics, summary: errors ? `${errors} error(s)` : "compiles" };
        },
    };

    ops.push_code = {
        action: "push",
        libraries: libArg,
        async run(args, ctx) {
            const library = idArg(args, "library");
            const list = Array.isArray(args.functions) ? args.functions : [];
            if (!list.length || list.some(f => !f || !f.function || typeof f.code !== "string")) throw new Error('"functions" is a list of { function, code }');
            const info = await h.withEditableLibrary(library, ctx, async ts => {
                const items = list.map(f => {
                    const row = transfer.functionRow(ts, f.function);
                    if (!row) throw new Error(`${library}.${f.function} not found`);
                    const d = efxBody.describeBody(row.Body);
                    if (d.kind === "flow" || d.unparsedFlow) throw new Error(`${library}.${f.function} is a widget flow. Use get_flow and push_widgets`);
                    fs.writeFileSync(backupPath(ctx, library, `${f.function}.cs`), d.code || "", "utf-8");
                    return { functionId: f.function, code: f.code, usings: d.usings };
                });
                let errors = [];
                const res = await client().applyFunctionsViaWrapper(library, items, ts).catch(e => {
                    if (/HTTP 404/.test(e.message)) return { oldWrapper: true }; // no Utilities wrapper here
                    throw e;
                });
                if (res.oldWrapper) {
                    const exact = await client().getLibraryExact(library);
                    exact.EfxLibrary[0].RowMod = "U";
                    for (const it of items) Object.assign(transfer.functionRow(exact, it.functionId), { Body: EpicorClient.packCode(it.code, it.usings || ""), RowMod: "U" });
                    errors = (await client().applyExact(exact)).errors;
                } else if (!res.saved) errors = items.flatMap(it => ((res.perFunction[it.functionId] || {}).errors || []).map(e => `${it.functionId}: ${e}`));
                const back = await client().getLibrary(library);
                const wrong = items.filter(it => efxBody.normalizeCode(EpicorClient.extractCode(transfer.functionRow(back, it.functionId).Body).code) !== efxBody.normalizeCode(it.code)).map(it => it.functionId);
                const ok = !errors.length && !wrong.length;
                return { ok, errors: [...new Set(errors)], backupFolder: h.backupFolder(ctx),
                    summary: ok ? `saved ${items.length} function(s) in ${library}` : errors.length ? "Epicor refused it, so nothing was saved" : `saved, but ${wrong.join(", ")} doesn't match what was sent` };
            });
            await refreshLibrary(library);
            return h.withDemoteInfo(info.value, info, library);
        },
    };

    // ───────────────────────────── whole libraries ─────────────────────────────

    // One save that makes `library` on the active profile match `src`.
    async function matchLibrary(src, source, library, scope, preview, ctx) {
        const c = client();
        let before, isNew = false;
        if (await listed(library)) before = await c.getLibraryExact(library);
        else { isNew = true; before = transfer.newLibrary(await c.getDefaults(), library); }
        let p = transfer.plan(src, before, library, isNew, scope);
        const out = { library, changes: p.changes, onlyHere: p.extras };
        const said = (ok, saved, verified, summary) => ({ ok, saved, verified, ...out, summary });

        const missing = [];
        for (const l of p.needsLibraries) if (!(await listed(l))) missing.push(l);
        if (missing.length) return said(false, false, false, `nothing was changed: ${library} uses ${missing.join(", ")}, which this profile doesn't have. Sync that first`);
        if (!p.changes.length) return said(true, false, true, `${library} already matches ${source}`);
        const row = before.EfxLibrary[0];
        const promoted = !isNew && !!row.Published;
        if (preview) return said(true, false, false, `preview: ${p.changes.length} change(s)${promoted ? ", and the library is promoted" : ""}. Nothing was changed`);
        if (!isNew && row.Frozen && !promoted) throw new Error(`${library} is read-only (frozen) without being promoted. rebuild_library fixes that`);

        // No snapshot, no save.
        if (!isNew) out.snapshot = saveSnapshot(ctx, library, before);
        const save = async () => {
            let error = null;
            try {
                const r = await c.applyExact(p.tableset);
                out.diagnostics = r.diagnostics;
                if (r.errors.length) error = `Epicor refused it, so nothing was changed: ${r.errors[0]}`;
            } catch (e) { error = `not saved: ${e.message}`; }
            // Read back even after an error: a lost answer can still have been a save.
            let left = null;
            try { left = transfer.plan(src, await c.getLibraryExact(library), library, false, scope).changes; } catch { /* reported below */ }
            const verified = !!left && !left.length;
            const saved = !error || verified;
            const summary = verified ? `${library} now matches ${source}`
                : error || (left ? `saved, but it still differs: ${left.join("; ")}` : "saved, but it couldn't be read back to check");
            return said(saved && verified, saved, verified, summary);
        };
        let result;
        if (promoted) {
            const info = await h.withEditableLibrary(library, ctx, async () => {
                p = transfer.plan(src, await c.getLibraryExact(library), library, false, scope);
                return save();
            });
            result = h.withDemoteInfo(info.value, info, library);
        } else {
            result = await save();
            if (isNew && result.saved) result.summary += ". It's new, so it isn't promoted";
        }
        if (p.notCopied.length) result.summary += `. Not copied: ${p.notCopied.join(", ")}`;
        await refreshLibrary(library);
        return result;
    }

    ops.sync_library = {
        action: "push", preview: true,
        needs: args => [{ action: "create" }, ...(args.deleteExtra ? [{ action: "delete" }] : []), { action: "read", profile: args.from }],
        libraries: libArg,
        async run(args, ctx) {
            const library = idArg(args, "library"), from = str(args, "from");
            const src = await (await h.makeProfileClient(from, args.fromCompany)).getLibraryExact(library);
            const functions = Array.isArray(args.functions) && args.functions.length ? args.functions.map(String) : null;
            return matchLibrary(src, from, library, { functions, deleteExtra: !!args.deleteExtra && !functions }, !!args.preview, ctx);
        },
    };

    ops.apply_function = {
        action: "push",
        needs: args => [{ action: "read", profile: args.from }],
        libraries: libArg,
        async run(args, ctx) {
            const library = idArg(args, "library"), id = idArg(args, "function"), from = str(args, "from");
            const src = await (await h.makeProfileClient(from, args.fromCompany)).getLibrary(library);
            const row = src && transfer.functionRow(src, id);
            if (!row) throw new Error(`${library}.${id} not found on ${from}`);
            const info = await h.withEditableLibrary(library, ctx, async ts => {
                const have = transfer.functionRow(ts, id);
                if (!have) throw new Error(`${library}.${id} doesn't exist here. sync_library with functions: ["${id}"] creates it and brings what it needs`);
                fs.writeFileSync(backupPath(ctx, library, `${id}.body`), String(have.Body || ""), "utf-8");
                await client().saveFunctionBody(library, id, row.Body);
                const back = await client().getLibrary(library);
                const now = transfer.functionRow(back, id);
                const verified = !!now && transfer.sameBody(row.Body, now.Body);
                const sig = transfer.sigKey(transfer.signature(src, id)) === transfer.sigKey(transfer.signature(back, id));
                return { ok: verified, verified, signatureDiffers: !sig, backupFolder: h.backupFolder(ctx),
                    summary: `${verified ? `${library}.${id} matches ${from}` : `saved ${library}.${id}, but it doesn't match ${from}`}${sig ? "" : ". The signatures differ, only code was copied"}` };
            });
            await refreshLibrary(library);
            return h.withDemoteInfo(info.value, info, library);
        },
    };

    ops.snapshot_library = {
        action: "read",
        async run(args, ctx) {
            const library = idArg(args, "library");
            const file = saveSnapshot(ctx, library, await client().getLibraryExact(library));
            return { file, summary: `saved a snapshot of ${library}` };
        },
    };

    function readSnapshot(args) {
        const file = resolveInRoot(str(args, "file"), ["_backup"]);
        const ts = bigJson.parse(fs.readFileSync(file, "utf-8"));
        const id = ts && ts.EfxLibrary && ts.EfxLibrary[0] && ts.EfxLibrary[0].LibraryID;
        if (!id) throw new Error("Not a library snapshot");
        return { ts, id };
    }
    ops.restore_library = {
        action: "push", preview: true,
        needs: () => [{ action: "create" }, { action: "delete" }],
        libraries: args => { try { return [readSnapshot(args).id]; } catch { return []; } },
        async run(args, ctx) {
            const { ts, id } = readSnapshot(args);
            return matchLibrary(ts, "the snapshot", id, { functions: null, deleteExtra: true }, !!args.preview, ctx);
        },
    };

    // Judged by whether it's still listed, not by what Epicor answered.
    async function removeLibrary(id) {
        const said = [];
        try { said.push(...await client().uninstallLibrary(id)); } catch (e) { said.push(e.message); }
        if (!(await listed(id))) return;
        try {
            const ts = await client().getLibraryExact(id);
            ts.EfxLibrary[0].RowMod = "D";
            said.push(...(await client().applyExact(ts)).errors);
        } catch (e) { said.push(e.message); }
        if (!(await listed(id))) return;
        throw new Error(`Epicor didn't delete ${id}${said.length ? `: ${[...new Set(said)].join("; ")}` : ""}`);
    }
    // Create it and read it back. Throws what Epicor said, or what still differs.
    async function createFrom(src, name) {
        const c = client();
        const p = transfer.rebuildPlan(src, await c.getDefaults(), name);
        let said = null;
        try { said = (await c.applyExact(p.tableset)).errors[0] || null; } catch (e) { said = e.message; }
        let back;
        try { back = await c.getLibraryExact(name); } catch (e) { throw new Error(said || e.message); }
        const left = transfer.plan(src, back, name, false, { functions: null, deleteExtra: true }).changes;
        if (transfer.allowedCompanies(src) !== transfer.allowedCompanies(back)) left.push("which companies can use it");
        if (left.length) throw new Error(said || `it still differs: ${left.join("; ")}`);
    }
    const leftover = async () => { try { await removeLibrary(COPY); return ""; } catch (e) { return `. ${COPY} is still there: ${e.message}`; } };

    ops.rebuild_library = {
        action: "delete", preview: true,
        needs: args => [{ action: "create" }, ...(args.promote === false ? [] : [{ action: "promote" }])],
        async run(args, ctx) {
            const asked = idArg(args, "library"), promote = args.promote !== false;
            const src = await client().getLibraryExact(asked);
            const row = src.EfxLibrary[0], library = row.LibraryID;
            if (row.Published) throw new Error(`${library} is promoted, which is why it's read-only. demote_library is enough`);
            if (!row.Frozen) throw new Error(`${library} isn't read-only, so there's nothing to rebuild`);
            const p = transfer.rebuildPlan(src, await client().getDefaults(), library);
            const out = { library, steps: [`Create ${COPY} as a trial copy`, `Delete ${library}`, ...p.changes, ...(promote ? [`Promote ${library}`] : []), `Delete ${COPY}`] };
            if (p.notCopied.length) return { ok: false, ...out, summary: `nothing was changed: ${library} has ${p.notCopied.join(", ")}, which can't be recreated` };
            if (await listed(COPY)) return { ok: false, ...out, summary: `nothing was changed: ${COPY} is left from an earlier rebuild. Check it isn't needed, then delete it` };
            if (args.preview) return { ok: true, ...out, summary: "preview. Nothing was changed" };

            out.snapshot = saveSnapshot(ctx, library, src); // no snapshot, no delete
            const stop = async summary => { await refreshLibrary(library, COPY); return { ok: false, ...out, summary }; };
            const stillSafe = `${COPY} still has a working copy, and restore_library can put it back from ${out.snapshot}`;
            try { await createFrom(src, COPY); }
            catch (e) { return stop(`${library} wasn't touched, the trial copy failed: ${e.message}${await leftover()}`); }
            try { await removeLibrary(library); }
            catch (e) {
                // The copy only goes once the original is seen to be there.
                try { await client().getLibraryExact(library); }
                catch { return stop(`${library} MAY BE DELETED, it couldn't be read to check: ${e.message}. ${stillSafe}`); }
                return stop(`${e.message}${await leftover()}`);
            }
            // The same content just saved as the copy, so one retry.
            try { await createFrom(src, library).catch(() => createFrom(src, library)); }
            catch (e) { return stop(`${library} WAS DELETED AND ISN'T FULLY BACK: ${e.message}. ${stillSafe}`); }
            let summary = `${library} was rebuilt and matches the old one`, ok = true;
            if (promote) {
                try { await client().promoteToProduction(library); summary += ", and it's promoted"; }
                catch (e) { ok = false; summary += `. PROMOTE FAILED, promote it yourself: ${e.message}`; }
            }
            summary += await leftover();
            if (row.Owner) summary += `. You own it now (it was ${row.Owner})`;
            await refreshLibrary(library, COPY);
            return { ok, ...out, summary };
        },
    };

    ops.delete_library = {
        action: "delete",
        async run(args, ctx) {
            const ts = await client().getLibraryExact(idArg(args, "library"));
            const row = ts.EfxLibrary[0], library = row.LibraryID;
            if (row.Published) throw new Error(`${library} is promoted. demote_library first`);
            const snapshot = saveSnapshot(ctx, library, ts); // no snapshot, no delete
            await removeLibrary(library);
            await refreshLibrary(library);
            return { snapshot, summary: `deleted ${library}. restore_library can put it back from the snapshot` };
        },
    };

    // ───────────────────────────── widget flows ─────────────────────────────

    async function loadFlow(args) {
        if (args.library && args.function) {
            const library = idArg(args, "library"), id = idArg(args, "function");
            const ts = await client().getLibrary(library);
            const row = ts && transfer.functionRow(ts, id);
            if (!row) throw new Error(`${library}.${id} not found`);
            const d = efxBody.describeBody(row.Body);
            if (d.kind !== "flow") throw new Error(`${library}.${id} is code, not a widget flow`);
            return { body: d.xaml, desc: d, raw: row.Body, lib: ts.EfxLibrary[0], library, id, meta: { kind: "efx", libraryId: library, functionId: id } };
        }
        if (args.method && args.directiveId) {
            const source = bpmSourceArg(args), method = str(args, "method"), id = str(args, "directiveId");
            const ts = await bpm().getExact(source, method);
            const row = (ts.BpDirective || []).find(d => String(d.DirectiveID).toLowerCase() === id.toLowerCase());
            if (!row) throw new Error(`Directive ${id} not found on ${method}`);
            return { body: String(row.Body || ""), ts, row, source, method,
                meta: { kind: "bpm", source, bpMethodCode: method, directiveId: row.DirectiveID, directiveType: row.DirectiveType, name: row.Name } };
        }
        throw new Error("Give library + function, or method + directiveId");
    }
    function describeFlow(body) {
        const s = flow.summarize(body);
        if (!s) throw new Error("This flow can't be read");
        return s;
    }

    ops.get_flow = {
        action: "read",
        async run(args) {
            const t = await loadFlow(args);
            const s = describeFlow(t.body);
            const codeWidgets = [];
            for (const n of s.codeNodes) {
                const w = await api.writeWidgetFile({ meta: t.meta, nodeId: n.id, label: n.label, code: n.code }, profileRoot(), !!args.overwrite);
                codeWidgets.push({ nodeId: n.id, label: n.label, file: relToRoot(w.filePath), ...(w.kept ? { keptLocal: true } : {}) });
            }
            return { widgets: s.nodeCount, version: s.version, codeWidgets, flow: s.text, editable: flow.editable(t.body), summary: `read a flow of ${s.nodeCount} widget(s)` };
        },
    };

    async function saveDirectiveRow(ts, row, change, source, method) {
        const i = ts.BpDirective.indexOf(row);
        // Epicor wants the original row, then the changed one.
        ts.BpDirective.splice(i + 1, 0, { ...row, ...change, RowMod: "U" });
        const errors = await bpm().update(ts);
        if (errors.length) throw new Error(errors.join("; "));
        invalidateBpm(source, method);
        const back = await bpm().getBpmMethod(source, method);
        return (back.BpDirective || []).find(d => d.DirectiveID === row.DirectiveID) || null;
    }
    function invalidateBpm(source, method) {
        if (source !== "BO") return api.bpmTreeProvider().invalidateSource(source);
        const p = String(method).split(".");
        if (p.length >= 3) api.bpmTreeProvider().invalidateService(p[0].toUpperCase(), p[1], p[2]);
    }

    ops.edit_flow = {
        action: "push",
        async run(args, ctx) {
            const t = await loadFlow(args);
            if (describeFlow(t.body).version !== str(args, "version")) throw new Error("The flow changed since get_flow. Get it again, then edit");
            const body = flow.applyEdits(t.body, args.edits);
            let now;
            if (t.library) {
                if (t.lib.Published || t.lib.Frozen) throw new Error(`${t.library} is ${t.lib.Published ? "promoted" : "read-only (frozen)"}. Flow settings are only edited in an open library`);
                fs.writeFileSync(backupPath(ctx, t.library, `${t.id}.body`), String(t.raw || ""), "utf-8");
                await client().saveFunctionBody(t.library, t.id, efxBody.packFlowXaml(t.desc, body));
                await refreshLibrary(t.library);
                now = (await loadFlow(args)).body;
            } else {
                fs.writeFileSync(backupPath(ctx, "BPM", api.bpmMethodDirName(t.method), `${t.row.DirectiveID}.body.xml`), t.body, "utf-8");
                const back = await saveDirectiveRow(t.ts, t.row, { Body: body }, t.source, t.method);
                now = back && back.Body;
            }
            const s = flow.summarize(now);
            const verified = !!s && s.text === flow.summarize(body).text;
            return { ok: verified, saved: true, verified, version: s && s.version, flow: s && s.text, backupFolder: h.backupFolder(ctx),
                summary: verified ? `changed ${args.edits.length} setting(s)` : "saved, but the server copy doesn't match what was sent. get_flow to see it" };
        },
    };

    ops.push_widgets = {
        action: "push",
        needs: args => (args.force ? [{ action: "overwrite" }] : []),
        libraries: args => (Array.isArray(args.files) ? args.files : []).map(f => String(f).replace(/\\/g, "/").split("/"))
            .filter(p => p[0] === "Widgets" && p[1] !== "BPM" && p.length > 2).map(p => p[1]),
        async run(args, ctx) {
            const files = Array.isArray(args.files) ? args.files.map(String) : [];
            if (!files.length) throw new Error('"files" is the list of widget files from get_flow');
            const results = [], demoted = [], notes = [];
            for (const rel of files) {
                const r = { file: rel, ok: false };
                results.push(r);
                try {
                    const abs = resolveInRoot(rel, ["Widgets"]);
                    if (!fs.existsSync(abs)) throw new Error("File not found. get_flow writes it");
                    if (dirtyConflict(abs)) throw new Error(DIRTY_MSG);
                    const m = await api.resolveMapping(abs);
                    if (!m || !m.isWidgetCode) throw new Error("Not a widget file from get_flow");
                    const code = api.stripGeneratedHeaderInfo(fs.readFileSync(abs, "utf-8")).content;
                    const w = m.widgetMeta;
                    const target = w.kind === "efx" ? { library: w.libraryId, function: w.functionId } : { source: w.source, method: w.bpMethodCode, directiveId: w.directiveId };
                    const push = async () => {
                        const t = await loadFlow(target);
                        const node = describeFlow(t.body).codeNodes.find(n => n.id === m.nodeId);
                        if (!node) throw new Error(`Widget ${m.nodeId} isn't in the flow any more`);
                        if (!args.force) h.refuseIfChanged(abs, code, node.code);
                        const body = flow.setNodeCode(t.body, m.nodeId, code);
                        if (t.library) {
                            fs.writeFileSync(backupPath(ctx, t.library, `${t.id}.body`), String(t.raw || ""), "utf-8");
                            await client().saveFunctionBody(t.library, t.id, efxBody.packFlowXaml(t.desc, body));
                        } else {
                            fs.writeFileSync(backupPath(ctx, "BPM", api.bpmMethodDirName(t.method), `${t.row.DirectiveID}.body.xml`), t.body, "utf-8");
                            await saveDirectiveRow(t.ts, t.row, { Body: body }, t.source, t.method);
                        }
                        const back = describeFlow((await loadFlow(target)).body).codeNodes.find(n => n.id === m.nodeId);
                        if (!back || efxBody.normalizeCode(back.code) !== efxBody.normalizeCode(code)) throw new Error("Saved, but the server copy doesn't match the file");
                        api.recordBase(abs, code);
                    };
                    if (w.kind === "efx") {
                        const info = await h.withEditableLibrary(w.libraryId, ctx, push);
                        if (info.demoted) demoted.push(w.libraryId);
                        if (info.repromoteError) notes.push(info.repromoteError);
                        await refreshLibrary(w.libraryId);
                    } else await push();
                    r.ok = true;
                    r.message = `Pushed widget ${m.nodeId}`;
                } catch (e) { r.message = e.message; }
            }
            const n = results.filter(r => r.ok).length;
            return { ok: n === results.length && !notes.length, results, demoted, notes, backupFolder: h.backupFolder(ctx), summary: `pushed ${n} of ${results.length} widget(s)${notes.length ? `. ${notes.join(" ")}` : ""}` };
        },
    };

    // ───────────────────────────── BPMs ─────────────────────────────

    ops.list_directive_groups = {
        action: "read",
        async run(args) {
            const groups = await bpm().getDirectiveGroups(args.source ? bpmSourceArg(args) : "");
            return { count: groups.length, groups };
        },
    };

    ops.new_directive = {
        action: "create",
        async run(args) {
            const source = bpmSourceArg(args), name = str(args, "name"), code = args.code;
            if (typeof code !== "string" || !code.trim()) throw new Error('Missing argument "code"');
            const group = str(args, "group", { optional: true }) || "", enabled = args.enabled === true;
            const type = typeFromName(source, args.type);
            if (type === undefined) throw new Error(source === "DB" ? "Data directives are InTran or Standard" : "Method directives are Pre, Base or Post");
            const ts = await bpm().getExact(source, str(args, "method"));
            const row = (ts.BpMethod || [])[0];
            if (!row) throw new Error(`${args.method} not found in Epicor`);
            const method = row.BpMethodCode; // Epicor's own spelling from here on
            const same = d => d.DirectiveType === type && String(d.Name || "").trim().toLowerCase() === name.toLowerCase();
            const known = new Set((ts.BpDirective || []).map(d => d.DirectiveID));
            if ((ts.BpDirective || []).some(same)) throw new Error(`${method} already has a ${directiveTypeLabel(source, type)} directive named "${name}"`);
            const ds = await bpm().getNewDirective(ts, source, method, type);
            const added = ((ds && ds.BpDirective) || []).filter(d => d.RowMod === "A");
            if (added.length !== 1) throw new Error("Epicor didn't return one new directive");
            const def = definitionFor(source, ts, added[0].DirectiveID);
            if (def) {
                const diagnostics = await bpm().checkSnippet(code, def);
                if (diagnostics.some(d => d.severity === "error")) return { ok: false, saved: false, diagnostics, summary: "the code has errors, so nothing was created" };
            }
            Object.assign(added[0], { Name: name, DirectiveGroup: group, IsEnabled: enabled, Body: customCodeBody(added[0].DirectiveID, code) });
            let errors;
            try { errors = await bpm().update(ds); } catch (e) { errors = [e.message]; }
            // Look even after an error: Epicor can save a row and still complain.
            const back = await bpm().getBpmMethod(source, method).catch(e => { errors.push(`couldn't read it back: ${e.message}`); return null; });
            const saved = back && (back.BpDirective || []).find(d => same(d) && !known.has(d.DirectiveID));
            if (!saved) return { ok: false, saved: false, summary: errors.join("; ") || "Epicor took the save but the directive isn't there" };
            invalidateBpm(source, method);
            const got = flow.summarize(saved.Body);
            const verified = !errors.length && !!saved.IsEnabled === enabled && (saved.DirectiveGroup || "") === group
                && !!got && got.codeNodes.length === 1 && efxBody.normalizeCode(got.codeNodes[0].code) === efxBody.normalizeCode(code);
            return { ok: verified, saved: true, verified, directiveId: saved.DirectiveID, method, enabled: !!saved.IsEnabled,
                summary: (verified ? `created "${name}" on ${method}, ${enabled ? "enabled" : "disabled"}` : errors.length ? `created, but Epicor said: ${errors.join("; ")}` : "created, but the server copy doesn't match what was sent")
                    + (def ? "" : ". The code wasn't checked first") };
        },
    };

    ops.apply_directive = {
        action: "push",
        needs: args => [{ action: "read", profile: args.from }],
        async run(args, ctx) {
            const source = bpmSourceArg(args), method = str(args, "method"), from = str(args, "from");
            const find = (ts, id) => (ts.BpDirective || []).find(d => String(d.DirectiveID).toLowerCase() === id.toLowerCase());
            const theirs = find(await new BpmClient(await h.makeProfileClient(from, args.fromCompany)).getBpmMethod(source, method), str(args, "fromDirectiveId"));
            if (!theirs) throw new Error(`Directive ${args.fromDirectiveId} not found on ${from}`);
            const ts = await bpm().getExact(source, method);
            const row = find(ts, str(args, "directiveId"));
            if (!row) throw new Error(`Directive ${args.directiveId} not found here`);
            fs.writeFileSync(backupPath(ctx, "BPM", api.bpmMethodDirName(method), `${row.DirectiveID}.body.xml`), String(row.Body || ""), "utf-8");
            const back = await saveDirectiveRow(ts, row, { Body: theirs.Body }, source, method);
            const a = flow.summarize(theirs.Body), b = back && flow.summarize(back.Body);
            const verified = a && b ? a.text === b.text : !!back && back.Body === theirs.Body;
            return { ok: verified, saved: true, verified, backupFolder: h.backupFolder(ctx),
                summary: verified ? `"${row.Name}" matches ${from}. Enabled, order and group weren't touched` : `saved "${row.Name}", but it doesn't match ${from}` };
        },
    };

    // ───────────────────────────── BAQs ─────────────────────────────

    ops.list_baqs = {
        action: "read",
        async run(args) {
            const f = String(args.filter || "").toLowerCase();
            const all = (await client().listBaqs()).filter(b => !f || `${b.QueryID} ${b.Description || ""}`.toLowerCase().includes(f));
            return { count: all.length, baqs: all.slice(0, 1000).map(b => ({ baq: b.QueryID, description: b.Description || "", updatable: !!b.Updatable })), truncated: all.length > 1000 };
        },
    };
    ops.get_baq = {
        action: "read",
        async run(args) { return { baq: args.baq, definition: capped(compact(await client().getBaq(str(args, "baq")))) }; },
    };
    ops.run_baq = {
        action: "baq",
        async run(args) {
            const id = str(args, "baq");
            const top = h.intArg(args, "top", 1, 5000, 200);
            const all = await client().runBaq(id, args.params && typeof args.params === "object" ? args.params : {}, top);
            const rows = [];
            let left = MAX_TEXT;
            for (const r of all) {
                const size = JSON.stringify(r).length;
                if (size > left) break;
                left -= size;
                rows.push(r);
            }
            return { baq: id, rowCount: rows.length, moreRows: rows.length < all.length || all.length >= top, rows, summary: `${rows.length} row(s) from ${id}` };
        },
    };

    // ───────────────────────────── layers ─────────────────────────────

    const nameOf = r => r.LayerName || r.LayerDescription;
    async function readContent(mfx, app, layer, subType) {
        return layerContent.toLayerFile(await mfx.getAppForLayer(app, layer), { app, layer, subType }).content;
    }
    async function subTypeOf(mfx, app) {
        const info = await mfx.getApplicationInfo(app);
        if (!info) throw new Error(`App ${app} not found`);
        return info.SubType || "";
    }
    // Save a draft of `content` as a layer that isn't there yet, then look.
    async function createLayer(mfx, app, name, subType, content, row, what) {
        const request = layerContent.toSaveRequest({ app, layer: name, subType, content }, row);
        let error = null;
        try { await mfx.saveAppRequest(request); } catch (e) { error = e.message; }
        const exists = !!layerContent.findLayerRow(await mfx.getLayers(app), name);
        if (!exists) return { ok: false, saved: false, summary: error ? `not created: ${error}` : `Epicor accepted it, but ${name} isn't on ${app}` };
        let n = null;
        try { n = layerContent.differences(await readContent(mfx, app, name, subType), layerContent.contentOfRequest(request)); } catch { /* reported below */ }
        return { ok: n === 0, saved: true, verified: n === 0, app, layer: name,
            summary: n === 0 ? `created ${name} ${what}, as a draft` : n === null ? `created ${name}, but it couldn't be read back to check` : `created ${name}, but it differs in ${n} place(s) from what was sent` };
    }

    const allCompaniesId = () => (api.getProfiles().find(p => p.name === api.getActiveProfileName()) || {}).allCompaniesId || "";

    ops.rev_layer = {
        action: "layers",
        async run(args) {
            const app = segArg(args, "app"), from = segArg(args, "from");
            const mfx = await metafx();
            const rows = await mfx.getLayers(app);
            const row = layerContent.findLayerRow(rows, from);
            if (!row) throw new Error(`Layer ${from} not found on ${app}`);
            const d = new Date();
            const today = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
            const name = args.name ? segArg(args, "name") : layerContent.nextRevision(from, rows.map(nameOf), today);
            if (!name) throw new Error(`${from} isn't named V#_mod_date_initials, so give the new layer's name`);
            if (layerContent.findLayerRow(rows, name)) throw new Error(`${app} already has a layer ${name}`);
            const sub = await subTypeOf(mfx, app);
            const copy = layerContent.newLayerRow(row, name);
            // A V layer copied from PUBLISH takes the V layers' company, not PUBLISH's.
            if (layerContent.layerKind(from) !== layerContent.layerKind(name)) copy.Company = layerContent.stampFor(await mfx.listApps(), name, mfx.config.company, allCompaniesId());
            return { company: copy.Company, ...await createLayer(mfx, app, name, sub, await readContent(mfx, app, from, sub), copy, `from ${from}`) };
        },
    };

    ops.new_layer = {
        action: "layers",
        async run(args) {
            const app = segArg(args, "app"), name = segArg(args, "name");
            const mfx = await metafx();
            const rows = await mfx.getLayers(app);
            if (layerContent.findLayerRow(rows, name)) throw new Error(`${app} already has a layer ${name}`);
            const apps = await mfx.listApps();
            const info = apps.find(a => a.Id === app);
            if (!info) throw new Error(`App ${app} not found`);
            const company = typeof args.layerCompany === "string" ? args.layerCompany
                : layerContent.stampFor(apps, name, mfx.config.company, allCompaniesId());
            const sub = info.SubType || "";
            const row = { ...mfx._buildLayerInfo(app, { layerDescription: name, isNew: true }, true), Company: company };
            return { company, ...await createLayer(mfx, app, name, sub, await readContent(mfx, app, null, sub), row, `on ${app}`) };
        },
    };

    ops.publish_layer = {
        action: "publish",
        async run(args, ctx) {
            const app = segArg(args, "app"), layer = segArg(args, "layer");
            const mfx = await metafx();
            const row = layerContent.findLayerRow(await mfx.getLayers(app), layer);
            if (!row) throw new Error(`Layer ${layer} not found on ${app}`);
            if ("WIP" in row && !row.WIP && !row.HasDraftContent) throw new Error(`${layer} has no draft to publish. Nothing was changed`);
            const sub = await subTypeOf(mfx, app);
            const file = { app, layer, subType: sub, content: await readContent(mfx, app, layer, sub) };
            const request = layerContent.toPublishRequest(file, row);
            fs.writeFileSync(backupPath(ctx, "KineticLayers", app, `${layer}.json`), JSON.stringify({ row, file }, null, 2), "utf-8");
            try { await mfx.publishAppRequest(request); } catch (e) { return { ok: false, saved: false, summary: `not published: ${e.message}` }; }
            const after = layerContent.findLayerRow(await mfx.getLayers(app).catch(() => []), layer);
            const live = !!after && !after.WIP && !after.HasDraftContent;
            let n = null;
            try { n = layerContent.differences(await readContent(mfx, app, layer, sub), layerContent.contentOfRequest(request)); } catch { /* reported below */ }
            return { ok: live && n === 0, saved: true, verified: live && n === 0, backupFolder: h.backupFolder(ctx),
                summary: !live ? `Epicor accepted it, but ${layer} still shows a draft. Check it in App Studio`
                    : n === 0 ? `published ${app} / ${layer}` : n === null ? "published, but it couldn't be read back to check" : `published, but the server copy differs in ${n} place(s)` };
        },
    };

    async function otherMetafx(name, company) {
        return new KineticMetaFXClient((await h.makeProfileClient(name, company)).config);
    }
    ops.apply_layer = {
        action: "layers",
        needs: args => [{ action: "read", profile: args.from }],
        async run(args, ctx) {
            const app = segArg(args, "app"), theirs = segArg(args, "fromLayer"), layer = args.layer ? segArg(args, "layer") : theirs, from = str(args, "from");
            const src = await otherMetafx(from, args.fromCompany), mfx = await metafx();
            const row = layerContent.findLayerRow(await mfx.getLayers(app), layer);
            if (!row) throw new Error(`Layer ${layer} doesn't exist here. new_layer creates it`);
            const sub = await subTypeOf(src, app);
            const request = layerContent.toSaveRequest({ app, layer, subType: sub, content: await readContent(src, app, theirs, sub) }, row);
            fs.writeFileSync(backupPath(ctx, "KineticLayers", app, `${layer}.json`), JSON.stringify(await mfx.getAppForLayer(app, layer), null, 2), "utf-8");
            await mfx.saveAppRequest(request);
            let n = null;
            try { n = layerContent.differences(await readContent(mfx, app, layer, sub), layerContent.contentOfRequest(request)); } catch { /* reported below */ }
            return { ok: n === 0, saved: true, verified: n === 0, backupFolder: h.backupFolder(ctx),
                summary: n === 0 ? `${layer} matches ${from}, saved as a draft` : n === null ? "saved as a draft, but it couldn't be read back to check" : `saved as a draft, but it differs from ${from} in ${n} place(s)` };
        },
    };

    ops.compare_layers = {
        action: "read",
        needs: args => [{ action: "read", profile: args.other }],
        async run(args) {
            const other = str(args, "other");
            const [a, b] = [await metafx(), await otherMetafx(other, args.otherCompany)];
            const side = l => l && { layer: l.LayerName, company: l.Company, published: l.IsPublished, draft: l.HasDraftContent, updated: l.LastUpdated, by: l.LastUpdatedBy };
            if (args.app && args.layer) {
                const app = segArg(args, "app"), la = segArg(args, "layer"), lb = args.otherLayer ? segArg(args, "otherLayer") : la;
                const [ra, rb] = await Promise.all([a.getAppForLayer(app, la), b.getAppForLayer(app, lb)]);
                const sections = compareLayers.diffAppSections(ra, rb).filter(s => s.items.length);
                return { app, a: la, b: lb, sections: capped(sections.map(s => ({ ...s, items: s.items.map(({ a: _a, b: _b, ...i }) => i) }))) };
            }
            const [aa, bb] = await Promise.all([a.listApps(), b.listApps()]);
            const r = compareLayers.buildLayerApps(aa, bb, a.config.company === b.config.company);
            const apps = r.apps.filter(x => (args.app ? x.id === args.app : x.status !== "in-both"))
                .map(x => ({ app: x.id, status: x.status, layers: x.layers.map(l => ({ layer: l.key, status: l.status, a: side(l.lA), b: side(l.lB) })) }));
            return { counts: r.counts, total: r.total, apps: capped(apps) };
        },
    };
}

module.exports = { addOps };
