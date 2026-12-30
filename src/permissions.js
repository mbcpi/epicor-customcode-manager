"use strict";
// What Claude may do on each profile: one switch per action, each Allow, Ask or
// Disallow. That's the whole rule set. Only VS Code changes them (EFx: Manage
// Profiles); the bridge reads them on every request.

const ACTIONS = [
    { key: "read", title: "Read and pull" },
    { key: "push", title: "Push code" },
    { key: "execute", title: "Execute functions" },
    { key: "promote", title: "Promote / demote" },
    { key: "create", title: "Create functions, libraries and BPMs" },
    { key: "delete", title: "Delete functions and libraries" },
    { key: "layers", title: "Save layer drafts" },
    { key: "publish", title: "Publish layers" },
    { key: "overwrite", title: "Overwrite newer Epicor changes" },
    { key: "baq", title: "Run BAQs" },
    { key: "profiles", title: "Edit profiles" },
];
const VALUES = ["allow", "ask", "disallow"]; // later = stricter
const TITLE = new Map(ACTIONS.map(a => [a.key, a.title]));

function clean(input) {
    const out = {};
    for (const { key } of ACTIONS) {
        const v = input && input[key];
        out[key] = VALUES.includes(v) ? v : "disallow";
    }
    return out;
}

// What the old off / read / write / risky level did, as switches. Promoting and
// overwriting used to come back as a question, so they start as Ask.
function fromLevel(level) {
    const p = clean({});
    if (["read", "write", "risky"].includes(level)) { p.read = "allow"; p.baq = "allow"; }
    if (["write", "risky"].includes(level)) {
        for (const k of ["push", "execute", "create", "delete", "layers", "profiles"]) p[k] = "allow";
        p.overwrite = "ask";
        if (level === "risky") p.promote = "ask";
    }
    return p;
}

function permissionsOf(profile) {
    if (profile && profile.permissions && typeof profile.permissions === "object") return clean(profile.permissions);
    return fromLevel(profile && profile.claudeAccess);
}

// The nearest old level, for an MCP server from before the switches. The
// extension still decides; this only stops the old server refusing by itself.
function legacyLevel(p) {
    const on = k => p[k] !== "disallow";
    if (on("promote")) return "risky";
    if (ACTIONS.some(a => !["read", "baq", "promote"].includes(a.key) && on(a.key))) return "write";
    return on("read") || on("baq") ? "read" : "off";
}

const strictest = list => list.reduce((a, b) => (VALUES.indexOf(b) > VALUES.indexOf(a) ? b : a), "allow");

module.exports = { ACTIONS, VALUES, TITLE, clean, fromLevel, permissionsOf, legacyLevel, strictest };
