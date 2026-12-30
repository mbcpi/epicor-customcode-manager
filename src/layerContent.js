"use strict";
// Kinetic layer content: GetApp result <-> local editable file <-> SaveApp request.
// Pure functions (no vscode, no I/O) so they can be tested on their own.
//
// Rules match real App Studio SaveApp captures (docs/layer-preview.md):
//  - layout, dataviews, rules, toolbar, pages, orphans: sent as GetApp returns them
//  - events: dashboards send every event; layers on base apps send only the
//    layer's own events (the ones carrying "mode": A/U/D). Base events have no mode.
//  - dashboards: top-level components carry layoutData { flexLayout, hostId }
//  - PatchInfo tokens go back in: GetApp resolves e.g. navigation.dataSetId
//    "%datasetId%" -> "Req"; App Studio saves the token, not the value
// The local file holds exactly what save_layer sends.

const FIELD_MAP = [
    ["Layout", "layout"],
    ["Events", "events"],
    ["DataViews", "dataviews"],
    ["Pages", "pages"],
    ["Rules", "rules"],
    ["ToolBar", "tools"],
    ["Orphans", "orphans"],
];

const isDashboard = subType => /^dashboard$/i.test(subType || "");

// Sections each PatchInfo Type applies to.
const PATCH_SECTIONS = { layout: ["layout", "pages"], events: ["events"], rules: ["rules"] };

// Put PatchInfo tokens back: on objects whose guid/id is p.Id, if p.Property
// (a dotted path) still holds p.Value, set it back to p.Name. Mutates content.
function restorePatchTokens(content, patchInfo) {
    for (const p of patchInfo || []) {
        if (!p || !p.Id || !p.Property || !p.Name) continue;
        const keys = String(p.Property).split(".");
        const visit = node => {
            if (Array.isArray(node)) { node.forEach(visit); return; }
            if (!node || typeof node !== "object") return;
            if (node.guid === p.Id || node.id === p.Id) {
                let parent = node;
                for (const k of keys.slice(0, -1)) parent = parent && parent[k];
                const last = keys[keys.length - 1];
                if (parent && typeof parent === "object" && parent[last] === p.Value) parent[last] = p.Name;
            }
            for (const v of Object.values(node)) if (v && typeof v === "object") visit(v);
        };
        for (const section of PATCH_SECTIONS[String(p.Type || "").toLowerCase()] || []) visit(content[section]);
    }
    return content;
}

// GetApp returnObj -> local file object.
function toLayerFile(getApp, { app, layer, subType, serverChangedOn }) {
    if (!getApp || !getApp.Layout) throw new Error(`GetApp returned no Layout for ${app} / ${layer}`);
    const type = subType || getApp.Layout.viewType || "";
    const content = {};
    for (const [from, to] of FIELD_MAP) content[to] = getApp[from] ?? (to === "layout" ? {} : []);
    if (!isDashboard(type)) content.events = content.events.filter(e => e && e.mode);
    restorePatchTokens(content, getApp.PatchInfo);
    return {
        app, layer, subType: type,
        pulledAt: new Date().toISOString(),
        serverChangedOn: serverChangedOn || null,
        content,
    };
}

// Local file object + fresh GetLayers row -> SaveApp request (draft).
function toSaveRequest(file, layerRow) {
    const c = file && file.content;
    if (!c || !c.layout) throw new Error("Layer file has no content.layout");
    if (!layerRow) throw new Error(`Layer ${file.layer} not found on the server`);
    const subType = file.subType || c.layout.viewType || "Dashboard";
    const layout = JSON.parse(JSON.stringify(c.layout));
    if (isDashboard(subType)) {
        for (const comp of layout.components || []) {
            if (comp && typeof comp === "object" && !comp.layoutData) comp.layoutData = { flexLayout: true, hostId: layout.name };
        }
    }
    return {
        id: file.app,
        viewType: subType,
        layout,
        pages: c.pages || [],
        orphans: c.orphans || [],
        tools: c.tools || [],
        commentText: "",
        deviceType: "Desktop",
        rules: c.rules || [],
        events: c.events || [],
        dataviews: c.dataviews || [],
        serializedEvents: null,
        applicationType: "view",
        subApplicationType: subType,
        uxAppVersion: 0,
        layerInfo: { ...layerRow, WIP: true, HasDraftContent: true, Content: null },
    };
}

// GetLayers row for a layer name (LayerName or LayerDescription).
function findLayerRow(rows, layer) {
    return (rows || []).find(r => r && (r.LayerName === layer || r.LayerDescription === layer)) || null;
}

// A saved draft as a PublishApp request: the same content, no longer a draft.
function toPublishRequest(file, layerRow) {
    const r = toSaveRequest(file, layerRow);
    Object.assign(r.layerInfo, { WIP: false, HasDraftContent: false });
    return r;
}

// GetLayers row for a layer that doesn't exist yet, modelled on one that does.
function newLayerRow(from, name) {
    const r = { ...from, LayerName: name, LayerDescription: name, IsNew: true };
    if ("IsPublished" in r) r.IsPublished = false;
    if ("SysRevID" in r) r.SysRevID = 0;
    if ("SysRowID" in r) r.SysRowID = "00000000-0000-0000-0000-000000000000";
    return r;
}

// V layers (V1, V07_2272_...) are one kind; any other name is its own kind
// (PUBLISH). Each kind has its own company stamp.
const layerKind = name => { const n = String(name || "").trim().toUpperCase(); return /^V\d/.test(n) ? "V" : n; };

// What most layers of the same kind as `name` have here, else what most layers have. Null when there are no custom layers.
function usualCompany(apps, name, sameKindOnly = false) {
    const custom = apps.flatMap(a => a.Layers || []).filter(l => l && l.TypeCode === "KNTCCustLayer" && !l.SystemFlag);
    const same = custom.filter(l => layerKind(l.LayerName) === layerKind(name));
    const count = new Map();
    for (const l of same.length || sameKindOnly ? same : custom) count.set(l.Company || "", (count.get(l.Company || "") || 0) + 1);
    return count.size ? [...count].sort((a, b) => b[1] - a[1])[0][0] : null;
}

// The company a new layer gets. PUBLISH: the profile's All Companies tenant ID
// when it's set. Otherwise what the other layers of its kind have.
const stampFor = (apps, name, company, allCompaniesId) =>
    (layerKind(name) === "PUBLISH" && allCompaniesId) || (usualCompany(apps, name, !!allCompaniesId) ?? company);

// V07_2272_20260511_EA -> V08_2272_<today>_EA: one past the highest number for
// the same mod. Null when `from` isn't named like that.
function nextRevision(from, existing, today) {
    const re = /^V(\d+)_(.+)_(\d{8})_([A-Za-z]+)$/;
    const m = String(from).match(re);
    if (!m) return null;
    const last = Math.max(...[from, ...existing].map(n => String(n || "").match(re)).filter(x => x && x[2] === m[2]).map(x => Number(x[1])));
    return `V${String(last + 1).padStart(m[1].length, "0")}_${m[2]}_${today}_${m[4]}`;
}

const contentOfRequest = r => ({
    layout: r.layout || {}, events: r.events || [], dataviews: r.dataviews || [], pages: r.pages || [],
    rules: r.rules || [], tools: r.tools || [], orphans: r.orphans || [],
});

// How many values differ between two contents. Key order doesn't count.
function differences(a, b) {
    const flat = (v, path, out) => {
        if (v && typeof v === "object") {
            const keys = Object.keys(v);
            if (!keys.length) out.set(path, Array.isArray(v) ? "[]" : "{}");
            for (const k of keys) flat(v[k], `${path}/${k}`, out);
        } else out.set(path, JSON.stringify(v) ?? "null");
        return out;
    };
    const fa = flat(a, "", new Map()), fb = flat(b, "", new Map());
    return [...new Set([...fa.keys(), ...fb.keys()])].filter(k => fa.get(k) !== fb.get(k)).length;
}

module.exports = { layerKind, stampFor, toPublishRequest, newLayerRow, nextRevision, contentOfRequest, differences, FIELD_MAP, toLayerFile, toSaveRequest, findLayerRow, restorePatchTokens };
