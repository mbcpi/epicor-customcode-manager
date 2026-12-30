"use strict";
// One interface over both ways Epicor stores a widget flow: classic XAML
// (widgetXaml.js) and the Kinetic BPM designer's JSON model.
//
//   summarize(body)            -> { nodeCount, codeNodes, onlyCustomCode, text, version } | null
//   setNodeCode(body, id, cs)  -> body
//   editable(body)             -> [{ node, label, kind, fields: [{ key, label, value, type }] }]
//   applyEdits(body, edits)    -> body, checked to have changed only those fields

const crypto = require("crypto");
const xaml = require("./widgetXaml");
const { locate, at, splice } = require("./jsonEdit");

// ── the JSON model ───────────────────────────────────────────────────────────

function model(body) {
    const t = String(body || "").trim();
    if (!t.startsWith("{")) return null;
    let v;
    try { v = JSON.parse(t); } catch { return null; }
    return v && (v.Nodes !== undefined || v.Links !== undefined || v.Version !== undefined) ? v : null;
}

// Json.NET wraps collections as { $type, $values: [...] }.
function unwrap(v) {
    if (Array.isArray(v)) return v.map(unwrap);
    if (v && typeof v === "object") {
        if (Array.isArray(v.$values)) return v.$values.map(unwrap);
        return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, unwrap(x)]));
    }
    return v;
}
const shortType = t => String(t || "").split(",")[0].split(".").pop().trim();
const LABELS = {
    CustomCodeAction: "Execute Custom Code", CustomCodeCondition: "C# Condition", FieldCondition: "Field Condition",
    RaiseExceptionAction: "Raise Exception", ShowMessageAction: "Show Message", LogMessageAction: "Log Message",
    SetDataFieldAction: "Set Data Field", SendEmailAction: "Send E-mail", CallMethodAction: "Invoke BO Method",
    CompleteMethodCallAction: "Complete Method Call", EnablePostDirectiveAction: "Enable Post Directive",
    EnableDirectivesAction: "Enable Post Directive", InvokeFunctionAction: "Invoke Function",
    InvokeExternalMethodAction: "Invoke External Method", AttachDataTagAction: "Attach Data Tag",
    RemoveDataTagAction: "Remove Data Tag", AttachHoldAction: "Attach Hold", RemoveHoldsAction: "Remove Holds",
    ActivityTrackingAction: "Activity Tracking",
};
const labelOf = t => LABELS[t] || t;

// Start node depth first (next, true, false), then unreachable ones as stored.
function walkOrder(m) {
    const nodes = Array.isArray(m.Nodes) ? m.Nodes : [];
    const L = m.Links || m;
    const ids = nodes.filter(n => n && n.Id != null).map(n => String(n.Id));
    const order = [];
    const stack = L.StartNodeId != null ? [String(L.StartNodeId)] : [];
    while (stack.length) {
        const id = stack.pop();
        if (order.includes(id) || !ids.includes(id)) continue;
        order.push(id);
        for (const map of ["FalseNodes", "TrueNodes", "NextNodes"]) {
            const t = L[map] && L[map][id];
            if (t != null) stack.push(String(t));
        }
    }
    for (const id of ids) if (!order.includes(id)) order.push(id);
    return order;
}

const isStep = n => n.type === "step";

// Step actions with Code, and each condition item with Code ("<node>-c<n>").
function jsonCodeNodes(raw) {
    const m = unwrap(raw);
    const byId = new Map((m.Nodes || []).map(n => [String(n.Id), n]));
    const out = [];
    for (const id of walkOrder(m)) {
        const n = byId.get(id);
        const dn = String(n.DisplayName || "").trim();
        const named = base => (dn ? `${base} "${dn}"` : base);
        if (n.Action && typeof n.Action.Code === "string") {
            const t = shortType(n.Action.$type);
            out.push({ id, type: "step", label: named(labelOf(t)), localName: t, code: n.Action.Code.replace(/\r\n/g, "\n") });
        }
        ((n.Condition && n.Condition.Items) || []).forEach((it, j) => {
            const c = it && it.Condition;
            if (!c || typeof c.Code !== "string") return;
            const t = shortType(c.$type);
            out.push({ id: `${id}-c${j + 1}`, type: "condition", label: named(`${labelOf(t)} ${j + 1}`), localName: t, code: c.Code.replace(/\r\n/g, "\n") });
        });
    }
    return out;
}

function nodesArray(root) {
    const n = at(root, ["Nodes"]);
    const list = n && (n.type === "array" ? n : at(n, ["$values"]));
    if (!list || list.type !== "array") throw new Error("No Nodes in the directive model");
    return list.items;
}
const itemsOf = n => (!n ? [] : n.type === "array" ? n.items : (at(n, ["$values"]) || { items: [] }).items || []);
const idOf = n => { const v = at(n, ["Id"]); return v && v.value != null ? String(v.value) : null; };

function jsonSetCode(body, nodeId, code) {
    const m = String(nodeId).match(/^(.+)-c([1-9]\d*)$/);
    const root = locate(body);
    const find = id => nodesArray(root).find(n => idOf(n) === id);
    const node = m ? find(m[1]) : find(String(nodeId));
    if (!node) throw new Error(`Widget "${nodeId}" not found in the flow`);
    const target = m ? at(itemsOf(at(node, ["Condition", "Items"]))[Number(m[2]) - 1], ["Condition", "Code"]) : at(node, ["Action", "Code"]);
    if (!target || target.type !== "string") throw new Error(`Widget "${nodeId}" has no custom code`);
    // Epicor stores CRLF here; keep whichever the widget used.
    const lf = String(code).replace(/\r\n/g, "\n");
    const text = target.value.includes("\r\n") ? lf.replace(/\n/g, "\r\n") : lf;
    return splice(body, [{ start: target.start, end: target.end, text: JSON.stringify(text) }]);
}

// ── both formats ─────────────────────────────────────────────────────────────

function summarize(body) {
    const version = crypto.createHash("sha256").update(String(body || "")).digest("hex").slice(0, 16);
    const raw = model(body);
    if (raw) {
        const nodeCount = (unwrap(raw).Nodes || []).length;
        if (!nodeCount) return null;
        const codeNodes = jsonCodeNodes(raw);
        const c = require("./compareBpm").jsonToCanonical(raw);
        return { nodeCount, codeNodes, onlyCustomCode: nodeCount === 1 && codeNodes.length === 1, text: c ? c.text : "", version };
    }
    const s = xaml.summarizeFlow(body);
    return s ? { ...s, text: xaml.directiveToCanonicalText(body) || "", version } : null;
}

function setNodeCode(body, nodeId, code) {
    return model(body) ? jsonSetCode(body, nodeId, code) : xaml.setNodeCode(body, nodeId, code);
}

// The C# pull_directive uses: the first custom-code step.
function firstCode(body) {
    const raw = model(body);
    if (!raw) return null;
    return jsonCodeNodes(raw).find(isStep) || null;
}

// ── settings on existing widgets ─────────────────────────────────────────────
// Each field: { key, label, value, type, set } where set(value) queues the
// change. type: text | multiline | bool | number | choice:A|B.

const JOIN = "choice:And|Or";
const OPS = "choice:EqualsTo|NotEqualsTo|MoreThen|LessThen|MoreThenOrEquals|LessThenOrEquals|BeginsWith|EndsWith|Contains|Matches";
const COMMON = ["Field", "Field/TableName", "Field/ColumnName", "Expression", "Expression/Text", "Value", "VariableName"];
const FN_IDS = ["LibraryID", "FunctionID", "LibraryId", "FunctionId"];

function jsonFields(node) {
    const out = [];
    const invoke = /^Invoke(EpicorFunctionAction2?|FunctionAction)$/.test(shortType((at(node, ["Action", "$type"]) || {}).value));
    const add = (base, section, paths) => {
        for (const p of paths) {
            const key = [...base, ...p.split("/")];
            const v = at(node, key);
            if (!v || !["string", "boolean", "number"].includes(v.type)) continue;
            const last = key[key.length - 1];
            if (FN_IDS.includes(last) && !(invoke && v.type === "string")) continue;
            let type = v.type === "boolean" ? "bool" : v.type === "number" ? "number" : "text";
            if (type === "text") {
                if (last === "Operator" && ["And", "Or"].includes(v.value)) type = JOIN;
                else if (/^(Message|Text|MessageText|StructuredText|Expression|Body|\$value|\d+)$/.test(last)) type = "multiline";
            }
            const label = /^(\$value|\d+)$/.test(last) ? "Text" : p === "Expression/Text" ? "Expression" : last;
            out.push({ key: key.join("/"), section, label, value: String(v.value), type, target: v });
        }
    };
    const inside = (path, prop) => {
        const n = at(node, [...path, prop]);
        if (!n) return [];
        const base = n.type === "array" ? [...path, prop] : [...path, prop, "$values"];
        return itemsOf(n).map((item, i) => ({ item, path: [...base, String(i)], n: i + 1 }));
    };
    add([], "Widget", ["DisplayName", "Description"]);
    const action = at(node, ["Action"]);
    if (action && action.type === "object" && (at(action, ["Code"]) || {}).type !== "string") {
        add(["Action"], "Action", [...COMMON, ...FN_IDS]);
        add(["Action"], "Message", ["Title", "Message", "MessageText", "Message/Text", "Text", "StructuredText", "StructuredText/Text", "Subject", "Body"]);
        for (const c of ["StructuredText", "Message"]) for (const { item, path, n } of inside(["Action", c], "Items")) {
            if (item.type === "string") add(path.slice(0, -1), `Message ${n}`, [path[path.length - 1]]);
            else if (shortType((at(item, ["$type"]) || {}).value) === "String") add(path, `Message ${n}`, ["$value"]);
        }
        for (const prop of ["InputParameters", "OutputParameters", "Parameters", "ParameterBindings", "Bindings"]) {
            for (const { item, path } of inside(["Action"], prop)) {
                const name = (at(item, ["ParameterName"]) || {}).value || "";
                add(path, `${prop} ${name}`.trim(), ["VariableName", "Value", "Expression", "Expression/Text",
                    "BindingTarget/VariableName", "BindingTarget/Value", "BindingTarget/Expression", "BindingTarget/Expression/Text"]);
            }
        }
    }
    for (const { item, path, n } of inside(["Condition"], "Items")) {
        const cond = at(item, ["Condition"]);
        const section = `Condition ${n} ${shortType((at(cond, ["$type"]) || {}).value)}`;
        if (n > 1) add(path, section, ["Operator"]);
        add(path, section, ["Negate"]);
        if ((at(cond, ["Code"]) || {}).type !== "string") {
            add([...path, "Condition"], section, [...COMMON, "Operator", "Filter", "Negate", "TableName", "ColumnName", "CompareValue", "CaseSensitive"]);
        }
    }
    return out;
}

// XAML attributes that are safe to edit, by widget.
const ATTRS = {
    ShowMessageAction: { Message: "multiline", Title: "text" }, LogMessageAction: { Message: "multiline", Severity: "text" },
    RaiseExceptionAction: { Message: "multiline" },
    SetDataFieldAction: Object.fromEntries(["TableName", "FieldName", "NewValue", "Value", "SetValueType", "ValueType"].map(k => [k, "text"])),
    EnableDirectivesAction: { DirectiveName: "text", GroupName: "text", DirectiveGroup: "text" },
    EnablePostDirectiveAction: { DirectiveName: "text", GroupName: "text", DirectiveGroup: "text" },
    CallMethodAction: { SvcCode: "text", MethodCode: "text", BOName: "text", MethodName: "text" },
    CompleteMethodCallAction: { SvcCode: "text", MethodCode: "text", BOName: "text", MethodName: "text" },
    SendEmailAction: { To: "text", CC: "text", From: "text", Subject: "text", Body: "multiline" },
    ActivityTrackingAction: { Description: "text", Status: "text" },
    AttachDataTagAction: { TagID: "text", DataTagID: "text" }, RemoveDataTagAction: { TagID: "text", DataTagID: "text" },
    InvokeExternalMethodAction: { AssemblyName: "text", TypeName: "text", MethodName: "text" },
    FieldChangedCondition: { FromValue: "text", ToValue: "text" },
};
for (const t of ["InvokeEpicorFunctionAction", "InvokeEpicorFunctionAction2", "InvokeFunctionAction"]) {
    ATTRS[t] = Object.fromEntries([...FN_IDS, "FunctionCode", "LibraryCode"].map(k => [k, "text"]));
}
for (const t of ["FieldCondition", "CallContextFieldCondition"]) {
    ATTRS[t] = { Operator: OPS, ...Object.fromEntries(["Filter", "LeftValue", "Left", "FieldName", "RightValue", "Right", "CompareValue"].map(k => [k, "text"])) };
}
for (const t of ["BpmDataFormAction", "BpmDataFormAction2"]) {
    ATTRS[t] = { ShowAlways: "bool", ...Object.fromEntries(["FormId", "Company", "CustomizationId", "CustomizationKey1", "CustomizationKey3", "CustomizationTypeCode"].map(k => [k, "text"])) };
}
const FIELD_WIDGETS = ["SetBpmDataFieldAction", "SetDataFieldAction", "FieldCondition", "FieldChangedCondition", "CallContextFieldCondition"];

const kids = (el, name) => {
    const out = [];
    for (let c = el && el.firstChild; c; c = c.nextSibling) if (c.nodeType === 1 && (!name || c.localName === name)) out.push(c);
    return out;
};
const kid = (el, name) => kids(el, name)[0] || null;

function xamlFields(widget) {
    const out = [];
    const attr = (el, name, key, section, label, type) => {
        if (el && el.hasAttribute(name)) out.push({ key, section, label, value: el.getAttribute(name), type, set: v => el.setAttribute(name, v) });
    };
    const properties = (el, prefix, section) => {
        const t = el.localName;
        for (const [name, type] of Object.entries(ATTRS[t] || {})) attr(el, name, `${prefix}.${name}`, section, name, type);
        if (!FIELD_WIDGETS.includes(t)) return;
        attr(kid(kid(el, `${t}.Expression`), "ExpressionDefinition"), "Text", `${prefix}.expression`, section, "Expression", "multiline");
        const col = kid(kid(el, `${t}.Field`), "ColumnInfo");
        attr(col, "TableName", `${prefix}.field.TableName`, section, "Table", "text");
        attr(col, "ColumnName", `${prefix}.field.ColumnName`, section, "Column", "text");
    };
    const t = widget.localName;
    properties(widget, "widget", "Properties");
    if (/^InvokeEpicorFunctionAction2?$/.test(t)) {
        for (const prop of ["InputParameters", "OutputParameters"]) {
            const w = kid(widget, `${t}.${prop}`);
            kids(kid(w, "Array") || w, "ParameterBinding2").forEach((pb, i) =>
                attr(kid(kid(pb, "ParameterBinding2.BindingTarget"), "VariableBindingTarget"), "VariableName",
                    `${prop}.${i}.variable`, prop, pb.getAttribute("ParameterName") || "Variable", "text"));
        }
    } else if (t === "ConditionBlock") {
        kids(kid(widget, "ConditionBlock.Items") || widget, "ConditionBlockItem").forEach((item, i) => {
            const cond = kids(kid(item, "ConditionBlockItem.Condition"))[0];
            if (!cond) return;
            const section = `Condition ${i + 1} ${cond.localName}`;
            if (i > 0) attr(item, "Operator", `condition.${i}.join`, section, "Join operator", JOIN);
            properties(cond, `condition.${i}`, section);
            if (cond.localName === "CustomCodeCondition") attr(cond, "Code", `condition.${i}.Code`, section, "Code", "multiline");
        });
    } else if (["ShowMessageAction", "RaiseExceptionAction", "LogMessageAction"].includes(t)) {
        const box = kid(kid(kid(widget, `${t}.StructuredText`), "StructuredMessage"), "StructuredMessage.Items") || widget;
        kids(box, "String").forEach((s, i) => {
            // Leave anything with markup inside it alone.
            if (s.childNodes.length > 1 || (s.firstChild && s.firstChild.nodeType !== 3)) return;
            out.push({ key: `message.${i}`, section: "Message", label: `Text ${i + 1}`, value: s.textContent, type: "multiline", set: v => { s.textContent = v; } });
        });
    }
    return out;
}

// { nodes: [{ id, label, kind, fields }], save() -> body }
function open(body) {
    const raw = model(body);
    if (raw) {
        const root = locate(body);
        const m = unwrap(raw);
        const byId = new Map(nodesArray(root).map(n => [idOf(n), n]));
        const plain = new Map((m.Nodes || []).map(n => [String(n.Id), n]));
        const patches = [];
        const nodes = walkOrder(m).map(id => {
            const p = plain.get(id);
            const kind = p.Condition ? "condition" : shortType(p.Action && p.Action.$type) || "Step";
            const fields = jsonFields(byId.get(id)).map(f => ({
                ...f,
                set: v => patches.push({ start: f.target.start, end: f.target.end,
                    text: f.type === "bool" ? v.toLowerCase() : f.type === "number" ? String(Number(v)) : JSON.stringify(v) }),
            }));
            return { id, label: String(p.DisplayName || "").trim() || (kind === "condition" ? "Condition" : labelOf(kind)), kind, fields };
        });
        return { nodes, save: () => splice(body, patches) };
    }
    const parsed = xaml.parseDirective(body);
    if (!parsed || !parsed.nodes.length) throw new Error("This flow can't be read");
    const nodes = parsed.nodes.map(n => {
        const prop = n.type === "condition" ? "DirectiveCondition.Condition" : "DirectiveStep.Action";
        const w = kids(kid(n._el, prop))[0]
            || kids(n._el).find(c => !c.localName.includes(".") && c.localName !== "VisualPropertiesStorage");
        return { id: n.id, label: (n.widget && n.widget.label) || n.type, kind: w ? w.localName : n.type, fields: w ? xamlFields(w) : [] };
    });
    return { nodes, save: () => xaml.serialize(parsed.doc) };
}

function editable(body) {
    let f;
    try { f = open(body); } catch { return null; }
    return f.nodes.filter(n => n.fields.length)
        .map(n => ({ node: n.id, label: n.label, kind: n.kind, fields: n.fields.map(({ key, label, value, type, section }) => ({ key, section, label, value, type })) }));
}

const lf = s => String(s).replace(/\r\n/g, "\n");
function valid(type, v) {
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v)) return false;
    if (type === "bool") return /^(true|false)$/i.test(v);
    if (type === "number") return v.trim() !== "" && Number.isFinite(Number(v));
    if (type.startsWith("choice:")) return type.slice(7).split("|").includes(v);
    return true;
}
const sameValue = (type, a, b) => type === "bool" ? a.toLowerCase() === b.toLowerCase() : type === "number" ? Number(a) === Number(b) : lf(a) === lf(b);

// Everything about a flow except the values of the fields in `skip`.
function outline(body, skip) {
    const s = summarize(body);
    const edges = model(body) ? JSON.stringify(unwrap(model(body)).Links || null)
        : JSON.stringify(xaml.parseDirective(body).edges);
    const fields = open(body).nodes.flatMap(n => n.fields.map(f => [n.id, f.key, skip.has(`${n.id}\n${f.key}`) ? null : f.value]));
    return JSON.stringify([s.nodeCount, s.codeNodes.map(c => [c.id, c.code]), edges, fields]);
}

function applyEdits(body, edits) {
    if (!Array.isArray(edits) || !edits.length) throw new Error("No edits given");
    const f = open(body);
    const touched = new Map();
    for (const e of edits) {
        const id = String(e.node), key = String(e.key), v = String(e.value);
        const field = (f.nodes.find(n => n.id === id) || { fields: [] }).fields.find(x => x.key === key);
        if (!field) throw new Error(`No setting "${key}" on widget "${id}". get_flow lists what can be edited`);
        if (touched.has(`${id}\n${key}`)) throw new Error(`"${key}" on widget "${id}" is listed twice`);
        if (!valid(field.type, v)) throw new Error(`"${v}" isn't a valid ${field.type.replace("choice:", "choice of ")} for "${key}"`);
        if (sameValue(field.type, v, field.value)) throw new Error(`"${key}" on widget "${id}" already has that value`);
        field.set(v);
        touched.set(`${id}\n${key}`, { id, key, v, type: field.type });
    }
    const changed = f.save();
    const skip = new Set(touched.keys());
    if (outline(body, skip) !== outline(changed, skip)) throw new Error("That edit would change more of the flow than the settings listed, so it was dropped");
    const back = open(changed);
    for (const t of touched.values()) {
        const got = (back.nodes.find(n => n.id === t.id) || { fields: [] }).fields.find(x => x.key === t.key);
        if (!got || !sameValue(t.type, got.value, t.v)) throw new Error(`"${t.key}" on widget "${t.id}" didn't take the new value`);
    }
    return changed;
}

module.exports = { model, summarize, setNodeCode, firstCode, editable, applyEdits };
