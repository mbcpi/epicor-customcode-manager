"use strict";
// Remembers which Epicor version a local file came from, so a push can tell
// when someone else changed it since. <profile folder>/_base/<path>.sha256

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { normalizeCode } = require("./efxBody");

const hash = code => crypto.createHash("sha256").update(normalizeCode(code)).digest("hex");

function baseFile(root, file) {
    const rel = root && path.relative(root, file);
    return !rel || rel.startsWith("..") || path.isAbsolute(rel) ? null : path.join(root, "_base", `${rel}.sha256`);
}
// Best effort: a missing record only means the next push can't compare.
function record(root, file, serverCode) {
    const f = baseFile(root, file);
    if (!f) return;
    try {
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, hash(serverCode), "utf-8");
    } catch { /* ignore */ }
}
// True when Epicor's code is neither what this file came from nor what it holds.
function changedSince(root, file, localCode, serverCode) {
    if (normalizeCode(localCode) === normalizeCode(serverCode)) return false;
    const f = baseFile(root, file);
    try { return fs.readFileSync(f, "utf-8").trim() !== hash(serverCode); } catch { return false; }
}

module.exports = { record, changedSince };
