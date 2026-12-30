"use strict";
// Change values inside a JSON text without re-serializing it. Kinetic saves
// directives as Json.NET models where "$type" has to stay the first property;
// JSON.stringify moves number-like keys ("1", "2") ahead of it.

// Tree of { start, end, type, value? , props? (Map), items? }.
function locate(text) {
    let i = 0;
    const ws = () => { while (/\s/.test(text[i] || "")) i++; };
    const fail = () => { throw new Error(`Not valid JSON near position ${i}`); };
    const string = () => {
        const start = i;
        for (i++; i < text.length && text[i] !== '"'; i++) if (text[i] === "\\") i++;
        if (text[i] !== '"') fail();
        i++;
        return JSON.parse(text.slice(start, i));
    };
    const value = () => {
        ws();
        const start = i, c = text[i];
        if (c === "{") {
            const props = new Map();
            i++; ws();
            while (text[i] !== "}") {
                if (text[i] !== '"') fail();
                const k = string();
                ws();
                if (text[i++] !== ":") fail();
                props.set(k, value());
                ws();
                if (text[i] === ",") { i++; ws(); } else if (text[i] !== "}") fail();
            }
            i++;
            return { start, end: i, type: "object", props };
        }
        if (c === "[") {
            const items = [];
            i++; ws();
            while (text[i] !== "]") {
                items.push(value());
                ws();
                if (text[i] === ",") { i++; ws(); } else if (text[i] !== "]") fail();
            }
            i++;
            return { start, end: i, type: "array", items };
        }
        if (c === '"') { const v = string(); return { start, end: i, type: "string", value: v }; }
        while (i < text.length && !/[\s,\]}]/.test(text[i])) i++;
        if (i === start) fail();
        const raw = text.slice(start, i);
        const v = JSON.parse(raw);
        return { start, end: i, type: v === null ? "null" : typeof v, value: v, raw };
    };
    const root = value();
    ws();
    if (i !== text.length) fail();
    return root;
}

function at(node, path) {
    for (const p of path) {
        if (!node) return undefined;
        node = node.type === "object" ? node.props.get(String(p)) : node.type === "array" ? node.items[Number(p)] : undefined;
    }
    return node;
}

// patches: [{ start, end, text }], not overlapping.
function splice(text, patches) {
    let out = text;
    for (const p of [...patches].sort((a, b) => b.start - a.start)) out = out.slice(0, p.start) + p.text + out.slice(p.end);
    return out;
}

module.exports = { locate, at, splice };
