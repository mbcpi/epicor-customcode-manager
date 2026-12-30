"use strict";
// Work out the one save that makes a library match a source: the same library
// on another profile, or a snapshot. Pure: no VS Code, no network. The result
// goes through a single ApplyChangesWithDiagnostics, so Epicor compiles all of
// it together and saves all of it or none of it.

const { describeBody, normalizeCode } = require("./efxBody");
const { directiveToCanonicalText } = require("./widgetXaml");

const EMPTY_GUID = "00000000-0000-0000-0000-000000000000";
// Reference tables, and what identifies a row in each.
const REFS = [
    ["EfxRefTable", "TableID", "table"],
    ["EfxRefService", "ServiceID", "service"],
    ["EfxRefAssembly", "Assembly", "assembly"],
    ["EfxRefLibrary", "LibraryRef", "library"],
];
// Owner, company and lock fields belong to the server they're on.
const SETTINGS = ["Description", "Notes", "Mode", "Private", "Disabled", "AllowCustomCodeWidgets", "AllowCustomCodeFunctions", "DirectDBAccess"];
const FN_SETTINGS = ["Description", "Kind", "RequireTransaction", "SingleRowMode", "Private", "Disabled", "Notes"];

const copy = v => JSON.parse(JSON.stringify(v));
const rows = (ts, table) => (ts && Array.isArray(ts[table]) ? ts[table] : []);
const text = v => String(v ?? "").trim();
const eq = (a, b) => text(a).toLowerCase() === text(b).toLowerCase();
const functionRow = (ts, id) => rows(ts, "EfxFunction").find(f => f.FunctionID === id);
// Null, missing, "", false and 0 are all "not set" to Epicor.
const same = (a, b) => (a || null) === (b || null);

const TYPES = { string: "System.String", bool: "System.Boolean", int: "System.Int32", long: "System.Int64", decimal: "System.Decimal", double: "System.Double", object: "System.Object" };
const typeName = t => TYPES[t] || t;

function signature(ts, id) {
    return rows(ts, "EfxFunctionSignature").filter(r => r.FunctionID === id)
        .sort((a, b) => Number(!!a.Response) - Number(!!b.Response) || (a.Order || 0) - (b.Order || 0));
}
const sigKey = list => JSON.stringify(list.map(p => [p.ArgumentName, typeName(text(p.DataType)), !!p.Response, !!p.Optional, p.DefaultValue || ""]));

function bodyText(body) {
    const d = describeBody(body);
    if (d.kind === "flow") return `flow\n${normalizeCode(directiveToCanonicalText(d.xaml) || d.xaml)}`;
    return `code\n${normalizeCode(d.code)}\nusings\n${normalizeCode(d.usings)}`;
}
const sameBody = (a, b) => bodyText(a) === bodyText(b);
const codeText = row => { const d = describeBody(row.Body); return d.kind === "flow" ? d.xaml : `${d.usings}\n${d.code}`; };

function newRow(source, library) {
    return { ...source, LibraryID: library, SysRevID: 0, SysRowID: EMPTY_GUID, RowMod: "A" };
}

const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const mentions = (code, name, service) => new RegExp(`\\b${esc(name)}${service ? "(Svc\\w*)?" : ""}\\b`, "i").test(code);

// The asked-for functions plus the ThisLib ones they call that the target lacks.
function withCallees(src, tgt, asked) {
    const out = [], queue = [...asked];
    while (queue.length) {
        const f = queue.pop();
        if (out.includes(f)) continue;
        const row = functionRow(src, f);
        if (!row) throw new Error(`Function ${f} isn't in the source`);
        for (const m of codeText(row).matchAll(/\bThisLib\s*\.\s*(\w+)/g)) {
            if (functionRow(src, m[1]) && !functionRow(tgt, m[1])) queue.push(m[1]);
        }
        out.push(f);
    }
    return out.sort();
}

// Signature rows for a save. Changed: the original row followed by its "U"
// copy; new: "A" with the next ParameterID; dropped: original then "D".
function signatureRows(ts, library, id, wanted) {
    const all = rows(ts, "EfxFunctionSignature");
    const out = all.filter(r => r.FunctionID !== id);
    const mine = all.filter(r => r.FunctionID === id);
    let next = Math.max(0, ...all.map(r => Number(r.ParameterID) || 0)) + 1;
    const match = (r, p) => r.ArgumentName === p.ArgumentName && !!r.Response === !!p.Response;
    for (const p of wanted) {
        const have = mine.find(r => match(r, p));
        const values = { DataType: p.DataType, Optional: !!p.Optional, DefaultValue: p.DefaultValue ?? "", Order: p.Order || 0 };
        if (!have) {
            out.push({ LibraryID: library, FunctionID: id, Response: !!p.Response, ParameterID: next++, ArgumentName: p.ArgumentName,
                DataTypeInfo: p.DataTypeInfo || "", ...values, SysRevID: 0, SysRowID: EMPTY_GUID, BitFlag: 0, RowMod: "A" });
        } else if (have.DataType !== values.DataType || !!have.Optional !== values.Optional
            || (have.DefaultValue || "") !== values.DefaultValue || (have.Order || 0) !== values.Order) {
            out.push({ ...have, RowMod: "" }, { ...have, ...values, RowMod: "U" });
        } else out.push(have);
    }
    for (const r of mine) if (!wanted.some(p => match(r, p))) out.push({ ...r, RowMod: "" }, { ...r, RowMod: "D" });
    return out;
}

// src, tgt: parsed tablesets. tgt can be an unsaved new library (isNew).
// scope: { functions: [ids] | null for the whole library, deleteExtra }
// -> { tableset, changes[], extras[], needsLibraries[], notCopied[] }
function plan(src, tgt, library, isNew, scope) {
    const srcLib = rows(src, "EfxLibrary")[0];
    const ts = copy(tgt);
    const lib = rows(ts, "EfxLibrary")[0];
    if (!srcLib) throw new Error("The source has no library row");
    if (!lib) throw new Error("The target has no library row");
    const table = t => (Array.isArray(ts[t]) ? ts[t] : (ts[t] = []));
    const whole = !scope.functions;
    const changes = isNew ? [`Create library ${library}`] : [];
    const extras = [];

    const settings = SETTINGS.filter(k => {
        const raise = k.startsWith("Allow") ? !!srcLib[k] && !lib[k]
            : k === "DirectDBAccess" ? (srcLib[k] || 0) > (lib[k] || 0) : isNew;
        return (whole || raise) && srcLib[k] !== undefined && !same(srcLib[k], lib[k]);
    });
    for (const k of settings) lib[k] = srcLib[k];
    if (settings.length) changes.push(`Set ${settings.join(", ")}`);

    const names = whole ? rows(src, "EfxFunction").map(f => f.FunctionID) : withCallees(src, tgt, scope.functions);
    const code = names.map(f => functionRow(src, f)).filter(Boolean).map(codeText).join("\n");

    // A few functions bring the references their code names. Assemblies can't be
    // told from code, so they always come along.
    const needs = new Set();
    for (const [t, key, label] of REFS) {
        for (const r of rows(src, t)) {
            const id = text(r[key]);
            const short = id.split(/[.:]/).pop();
            const wanted = whole || label === "assembly"
                || (label === "library" ? mentions(code, id, false) : mentions(code, short, label === "service"));
            if (!wanted) continue;
            if (label === "library") needs.add(id);
            const have = table(t).find(x => eq(x[key], id));
            if (!have) {
                table(t).push(newRow(r, library));
                changes.push(`Add ${label} ${id}`);
                continue;
            }
            // Copying a few functions never takes access away.
            const field = label === "table" ? "Updatable" : label === "library" ? "Mode" : null;
            const differs = field && (whole ? !same(r[field], have[field]) : field === "Updatable" && r[field] && !have[field]);
            if (differs) {
                have[field] = r[field] ?? null;
                have.RowMod = "U";
                changes.push(`Change ${label} ${id}`);
            }
        }
        if (whole) for (const have of table(t)) {
            const id = text(have[key]);
            if (rows(src, t).some(r => eq(r[key], id))) continue;
            if (scope.deleteExtra) { have.RowMod = "D"; changes.push(`Remove ${label} ${id}`); } else extras.push(`${label} ${id}`);
        }
    }

    for (const f of names) {
        const from = functionRow(src, f);
        const have = functionRow(ts, f);
        const sig = signature(src, f);
        const sigSame = sigKey(sig) === sigKey(signature(ts, f));
        if (!have) {
            table("EfxFunction").push({ ...newRow(from, library), Invalid: false });
            changes.push(`Add function ${f}`);
        } else {
            const what = [
                !sameBody(from.Body, have.Body) && "code",
                !sigSame && "signature",
                !FN_SETTINGS.every(k => same(from[k], have[k])) && "settings",
            ].filter(Boolean);
            if (!what.length) continue;
            if (what.includes("code")) have.Body = from.Body;
            for (const k of FN_SETTINGS) if (from[k] !== undefined) have[k] = from[k];
            have.RowMod = "U";
            changes.push(`Update function ${f} (${what.join(", ")})`);
        }
        if (!sigSame) ts.EfxFunctionSignature = signatureRows(ts, library, f, sig);
    }
    if (whole) for (const have of table("EfxFunction")) {
        if (names.includes(have.FunctionID)) continue;
        if (scope.deleteExtra) { have.RowMod = "D"; changes.push(`Delete function ${have.FunctionID}`); } else extras.push(`function ${have.FunctionID}`);
    }
    if (isNew) lib.RowMod = "A"; else if (changes.length) lib.RowMod = "U";

    const known = new Set(["EfxLibrary", "EfxFunction", "EfxFunctionSignature", ...REFS.map(r => r[0])]);
    const notCopied = whole ? Object.keys(src).filter(k => !known.has(k) && Array.isArray(src[k]) && src[k].length) : [];
    return { tableset: ts, changes, extras, needsLibraries: [...needs], notCopied };
}

// GetDefaults -> an empty, unsaved library.
function newLibrary(defaults, library) {
    const ts = JSON.parse(JSON.stringify(defaults).replace(/("(?:LibraryID|OriginalID)":)"@library"/g, (_m, k) => k + JSON.stringify(library)));
    const lib = rows(ts, "EfxLibrary")[0];
    if (!lib) throw new Error("GetDefaults returned no EfxLibrary row");
    Object.assign(lib, { RowMod: "A", AllowCustomCodeFunctions: true });
    if (!lib.DirectDBAccess) lib.DirectDBAccess = 2;
    ts.EfxFunction = [];
    ts.EfxFunctionSignature = [];
    return ts;
}

// Everything in src as a new library, with the companies allowed to use it and
// its sharing group.
function rebuildPlan(src, defaults, name) {
    const p = plan(src, newLibrary(defaults, name), name, true, { functions: null, deleteExtra: true });
    const group = src.EfxLibrary[0].SharedWithGroup;
    if (group !== undefined) p.tableset.EfxLibrary[0].SharedWithGroup = group;
    const companies = rows(src, "EfxLibraryMapping").map(r => newRow(r, name));
    if (companies.length) {
        p.tableset.EfxLibraryMapping = companies;
        p.changes.push(`Allow it in ${companies.length} company(s)`);
    }
    p.notCopied = p.notCopied.filter(t => t !== "EfxLibraryMapping");
    return p;
}
const allowedCompanies = ts => rows(ts, "EfxLibraryMapping").filter(r => r.Allowed === true).map(r => text(r.Company)).sort().join(",");

module.exports = { plan, newLibrary, rebuildPlan, allowedCompanies, signature, sigKey, sameBody, functionRow };
