#!/usr/bin/env node
"use strict";
// EFx MCP server. Claude calls a tool → this writes a request file into the
// active EFx profile's _claude folder → the EFx Manager extension in VS Code
// runs it (all Epicor calls, all credentials stay in VS Code) → this returns
// the result file as the tool result.
//
// Discovery: ~/.efx-manager/bridge.json, written by the extension (override
// with EFX_BRIDGE_FILE). No secrets in it, none read here.

const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { execFile, spawn } = require("child_process");
const { Server } = require("@modelcontextprotocol/sdk/server/index.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { ListToolsRequestSchema, CallToolRequestSchema, ListResourcesRequestSchema, ReadResourceRequestSchema } = require("@modelcontextprotocol/sdk/types.js");
const updater = require("./updater.js");
const { LIVE_VIEW_URI, LIVE_VIEW_HTML } = require("./liveView.js");

const BRIDGE_FILE = process.env.EFX_BRIDGE_FILE || path.join(os.homedir(), ".efx-manager", "bridge.json");
const ACK_WAIT_RUNNING_MS = 5000;
const ACK_WAIT_LAUNCH_MS = 30000;
const ASK_WAIT_MS = 5 * 60 * 1000 + 15000; // VS Code may be asking the user first

// ─── tool catalogue ──────────────────────────────────────────────────────────

const S = {
    str: d => ({ type: "string", description: d }),
    bool: d => ({ type: "boolean", description: d }),
    profile: { type: "string", description: "Name of the EFx profile that must be ACTIVE in VS Code (see list_profiles). Requests for any other profile are refused." },
    source: { type: "string", enum: ["BO", "DB", "DQ"], description: "BO = method directives, DB = data directives, DQ = updatable BAQ directives" },
    force: d => ({ type: "boolean", description: d || "Push even though Epicor changed since the pull. Read the server copy first" }),
    files: d => ({ type: "array", items: { type: "string" }, description: d }),
    from: { type: "string", description: "Source profile" },
    fromCompany: { type: "string", description: "Source company (default: its first)" },
    preview: { type: "boolean", description: "List the changes, change nothing" },
};
const PROMOTED_NOTE = " A promoted library is demoted for the change and always promoted again.";
const sigSchema = {
    type: "array",
    description: "Parameters. type is a .NET type name, e.g. System.String, System.Int32, System.Decimal, System.Boolean, System.DateTime, System.Data.DataSet.",
    items: {
        type: "object",
        properties: {
            name: S.str("Argument name"),
            type: S.str(".NET type"),
            direction: { type: "string", enum: ["in", "out"], description: "in = request, out = response" },
            optional: S.bool("Optional parameter"),
            default: S.str("Default value"),
        },
        required: ["name", "type", "direction"],
    },
};
function tool(name, description, properties = {}, required = [], timeout = 120000) {
    return {
        name, timeout, description,
        inputSchema: { type: "object", properties: { profile: S.profile, ...properties }, required: ["profile", ...required] },
    };
}
const TOOLS = [
    tool("status", "Active profile, company, connection state, authType and authState (ok / login-required / n/a for basic), and what each action does on this profile (allow, ask, disallow). On login-required the user runs EFx: Sign In in VS Code."),
    tool("list_libraries", "List every EFx library on the active environment (ID, description, published state, ...)."),
    tool("get_library", "One library: settings, every function with its signature, and its table/service/assembly/library references.",
        { library: S.str("Library ID"), includeCode: S.bool("Also return each function's code (can be large)") }, ["library"]),
    tool("get_function", "One function straight from Epicor: signature and code (or a readable view of a widget flow), plus the local file path it pulls to.",
        { library: S.str("Library ID"), function: S.str("Function ID") }, ["library", "function"]),
    tool("search_functions", "Search the code and names of every function on the active environment (cached index; refresh to rebuild). Returns library, function, line and the matching line.",
        { query: S.str("Text or regex"), regex: S.bool("Treat query as a regex"), caseSensitive: S.bool("Case sensitive"), word: S.bool("Whole word"), library: S.str("Only this library"), refresh: S.bool("Rebuild the index first") },
        ["query"], 180000),
    tool("pull", "Pull functions from Epicor to local .cs files (the files push_functions sends back). Pull one library, some functions of it, or everything. Local files that differ from Epicor are kept unless overwrite is true; files open with unsaved edits are always skipped.",
        { library: S.str("Library ID (omit with all=true)"), functions: { type: "array", items: { type: "string" }, description: "Only these function IDs" }, all: S.bool("Pull every library"), overwrite: S.bool("Overwrite local files that differ from Epicor") },
        [], 600000),
    tool("list_bpm", "List BPM directives. source BO = method directives (pass service like Erp.BO.SalesOrder, or a filter; with neither you get the service list), DB = data directives, DQ = updatable BAQ directives.",
        { source: { type: "string", enum: ["BO", "DB", "DQ"] }, service: S.str("BO only: Erp.BO.SalesOrder"), filter: S.str("Substring of method code or directive name") },
        ["source"], 180000),
    tool("pull_directive", "Pull one BPM directive's custom C# to a local file (directives with widgets only can't be pulled). Returns the file path for push_directives.",
        { source: { type: "string", enum: ["BO", "DB", "DQ"] }, method: S.str("BpMethodCode, e.g. Erp.BO.SalesOrder.Update or Erp.Part.Update"), directiveId: S.str("DirectiveID from list_bpm"), overwrite: S.bool("Replace a local file that differs from Epicor") },
        ["source", "method", "directiveId"]),
    tool("compare", "Compare two profiles (environments). kind functions = libraries/functions/references, kind bpm = all BPM directives. Returns only differences.",
        { profileA: S.str("Profile A"), companyA: S.str("Company in A (default: first)"), profileB: S.str("Profile B"), companyB: S.str("Company in B (default: first)"), kind: { type: "string", enum: ["functions", "bpm"] }, library: S.str("functions only: limit to one library"), includeCode: S.bool("with library: include both sides' code for differing functions") },
        ["profileA", "profileB"], 300000),

    tool("list_layers", "Kinetic layers on one app (unpublished included): name, type, company, draft state, last change. Without app: every app that has custom layers, and their names.",
        { app: S.str("App ID, e.g. Erp.UI.SalesOrderEntry or Ice.UIDbd.MyDashboard") }, [], 180000),
    tool("get_layer", "Pull one layer's content (GetApp, App Studio mode = draft) to <profile>/KineticLayers/<app>/<layer>.json for editing. A local file that differs from the server is kept unless overwrite is true.",
        { app: S.str("App ID"), layer: S.str("Layer name"), overwrite: S.bool("Replace a local file that differs from the server") }, ["app", "layer"], 180000),
    tool("preview_layer", "Render the layer's saved draft in real Kinetic (headless Chrome, App Studio preview URL) and return a screenshot. Run after save_layer to check a change.",
        { app: S.str("App ID"), layer: S.str("Layer name"), site: S.str("Site (default: the user's)"), width: { type: "integer", description: "Viewport width, 600-2560 (default 1440)" }, height: { type: "integer", description: "Viewport height, 400-1600 (default 900)" } }, ["app", "layer"], 120000),

    tool("open_preview", "Open the layer's saved draft, signed in, in a visible Chrome window on the user's machine so they can click through it. Reload that window (Cmd+R) after save_layer to see changes.",
        { app: S.str("App ID"), layer: S.str("Layer name"), site: S.str("Site (default: the user's)") }, ["app", "layer"], 120000),

    tool("show_live_preview", "Show the layer's saved draft live and clickable inline in the chat (real Kinetic in headless Chrome, streamed as frames). The user can click, type and scroll; its Reload button picks up a new save_layer. To look at it yourself, use preview_layer.",
        { app: S.str("App ID"), layer: S.str("Layer name"), site: S.str("Site (default: the user's)"), width: { type: "integer", description: "Page width, 600-2560 (default 1280)" }, height: { type: "integer", description: "Page height, 400-1600 (default 760)" } }, ["app", "layer"], 120000),
    tool("live_input", "View-only: replay clicks/keys/scrolls on a live preview and return a frame.",
        { viewId: S.str("Live view id"), actions: { type: "array", items: { type: "object" }, description: "click {x,y,count}, dblclick {x,y}, type {text}, key {key,shift}, scroll {x,y,dx,dy}, reload, wait" } }, ["viewId"], 90000),
    tool("live_close", "View-only: close a live preview.",
        { viewId: S.str("Live view id") }, ["viewId"], 30000),

    tool("save_layer", "Save the local layer file (from get_layer) to Epicor as a draft. publish_layer makes a draft live. Backs up the server draft first. Refuses if the layer changed on the server since the pull unless force is true.",
        { app: S.str("App ID"), layer: S.str("Layer name"), force: S.bool("Save even if the server copy changed since the pull") }, ["app", "layer"], 180000),
    tool("push_functions", "Push local .cs files (from pull) to Epicor. Several functions in one library go in ONE save — one compile, all or nothing; a single function and widget-flow functions push one at a time. Refused when Epicor changed since the pull, and for files open in VS Code with unsaved edits. Backs up the server version first. Returns per-function ok/errors/diagnostics." + PROMOTED_NOTE,
        { functions: { type: "array", items: { type: "object", properties: { library: S.str("Library ID"), function: S.str("Function ID") }, required: ["library", "function"] } }, force: S.force() },
        ["functions"]),
    tool("push_directives", "Push pulled BPM directive files back to Epicor (verified after save). Refused when Epicor changed since the pull. Paths are relative to the profile folder, as returned by pull_directive.",
        { files: S.files("Paths from pull_directive"), force: S.force() }, ["files"]),
    tool("new_function", "Create a code function in a library, optionally with its signature." + PROMOTED_NOTE,
        { library: S.str("Library ID"), function: S.str("New function ID"), description: S.str("Description"), signatures: sigSchema }, ["library", "function"]),
    tool("delete_function", "Delete a function (server body and signature are backed up locally first, and the local .cs moves to that backup)." + PROMOTED_NOTE,
        { library: S.str("Library ID"), function: S.str("Function ID") }, ["library", "function"]),
    tool("new_library", "Create an empty code library.",
        { library: S.str("New library ID"), description: S.str("Description") }, ["library"]),
    tool("add_reference", "Add a reference to a library. kind table: value ERP.Part (+ updatable); service: ERP:BO:Part; assembly: Newtonsoft.Json.dll; library: LibraryID (+ mode 0 normal, 1 read-only, 2 hidden)." + PROMOTED_NOTE,
        { library: S.str("Library ID"), kind: { type: "string", enum: ["table", "service", "assembly", "library"] }, value: S.str("Reference"), updatable: S.bool("table only"), mode: { type: "integer", enum: [0, 1, 2] } },
        ["library", "kind", "value"]),
    tool("set_table_updatable", "Make a table reference read-only or updatable." + PROMOTED_NOTE,
        { library: S.str("Library ID"), table: S.str("e.g. ERP.Part"), updatable: S.bool("true = updatable") }, ["library", "table", "updatable"]),
    tool("save_signatures", "Replace a function's whole signature (parameters not listed are removed). Old signature is backed up." + PROMOTED_NOTE,
        { library: S.str("Library ID"), function: S.str("Function ID"), signatures: sigSchema }, ["library", "function", "signatures"]),
    tool("regenerate_library", "Regenerate/validate a library on the server and return its validation errors.",
        { library: S.str("Library ID") }, ["library"], 300000),
    tool("execute_function", "Run an EFx function on the server. Unpromoted libraries run via the staging endpoint.",
        { library: S.str("Library ID"), function: S.str("Function ID"), params: { type: "object", description: "Request parameters by name" }, company: S.str("Company (default: active)") },
        ["library", "function"], 300000),
    tool("switch_profile", "Make another profile active in VS Code. Every later call passes the new profile name.",
        { target: S.str("Profile to activate"), company: S.str("Company in it") }, ["target"]),
    tool("switch_company", "Change the active company within the active profile.",
        { company: S.str("Company") }, ["company"]),
    tool("create_profile", "Create a profile. VS Code then asks the user for the password (basic only) and API key — they never pass through Claude. Entra profiles need clientId, tenantId and scope, and the user signs in with EFx: Sign In. The user sets what the new profile allows in VS Code.",
        { name: S.str("Profile name"), serverUrl: S.str("https://server/instance"), username: S.str("Epicor user ID"), companies: { type: "array", items: { type: "string" } }, allCompaniesId: S.str("Tenant ID Epicor stamps on all-company layers, e.g. T_12345. New PUBLISH layers get it"), autoPush: S.bool("Auto-push on save"), autoClean: S.bool("Delete local file on close"), authType: { type: "string", enum: ["basic", "entra"], description: "basic = Epicor user + password; entra = Microsoft Entra SSO (cloud)" }, clientId: S.str("Entra only: Kinetic native app client ID (GUID)"), tenantId: S.str("Entra only: tenant ID (GUID) or domain"), scope: S.str("Entra only: API scope, e.g. api://<webAppId>/<scopeName>") },
        ["name", "serverUrl", "username", "companies"], 300000),
    tool("update_profile", "Edit a profile's non-secret fields. Server URL and permissions are changed in VS Code.",
        { name: S.str("Profile to edit"), newName: S.str("Rename to"), username: S.str("User"), companies: { type: "array", items: { type: "string" } }, allCompaniesId: S.str("Tenant ID Epicor stamps on all-company layers, e.g. T_12345. New PUBLISH layers get it"), autoPush: S.bool("Auto-push"), autoClean: S.bool("Auto-clean"), authType: { type: "string", enum: ["basic", "entra"], description: "basic = Epicor user + password; entra = Microsoft Entra SSO (cloud)" }, clientId: S.str("Entra only: Kinetic native app client ID (GUID)"), tenantId: S.str("Entra only: tenant ID (GUID) or domain"), scope: S.str("Entra only: API scope, e.g. api://<webAppId>/<scopeName>") },
        ["name"]),
    tool("delete_profile", "Delete a profile and its stored credentials (not the active one).",
        { name: S.str("Profile to delete") }, ["name"]),
    tool("set_profile_secret", "Ask the user, in VS Code, to type a profile's password or API key. Entra profiles have no password — only kind apiKey.",
        { name: S.str("Profile"), kind: { type: "string", enum: ["password", "apiKey"] } }, ["name"], 300000),

    tool("promote_library", "Promote a library to production.", { library: S.str("Library ID") }, ["library"]),
    tool("demote_library", "Demote a library from production.", { library: S.str("Library ID") }, ["library"]),
    // ── checks ──
    tool("check_function", "Compile-check a code function with Epicor's own compiler, against its library's references and signature. Nothing is saved, so it works on promoted libraries and on Live. Checks the local file from pull, or code when given. checked=false means it wasn't checked, not that it passed.",
        { library: S.str("Library ID"), function: S.str("Function ID"), code: S.str("C# body (default: the local file)") }, ["library", "function"]),
    tool("validate_directive", "Compile-check a pulled BPM directive or directive widget file without saving it. Method and data directives. checked=false means it wasn't checked, not that it passed.",
        { file: S.str("Path from pull_directive or get_flow") }, ["file"]),

    // ── code without a file, whole libraries ──
    tool("push_code", "Push code for functions of one library without a local file. One save: one compile, all or nothing. Backs up the server version first." + PROMOTED_NOTE,
        { library: S.str("Library ID"), functions: { type: "array", items: { type: "object", properties: { function: S.str("Function ID"), code: S.str("C# body") }, required: ["function", "code"] } } }, ["library", "functions"], 300000),
    tool("sync_library", "Make a library here match the same library on another profile. Leave functions out for the whole library: settings, references, signatures and code. Or list functions to bring only those, plus the references they use and the ThisLib functions they call. Creates what's missing, the library included. One save: Epicor takes all of it or none. Snapshotted first, read back to verify. preview=true lists the changes without making them." + PROMOTED_NOTE,
        { from: S.from, fromCompany: S.fromCompany, library: S.str("Library ID"), functions: { type: "array", items: { type: "string" }, description: "Only these functions" }, deleteExtra: S.bool("Whole library only: also remove functions and references the source doesn't have"), preview: S.preview }, ["from", "library"], 300000),
    tool("apply_function", "Copy one function's body (code + usings, or the whole widget flow) from another profile into this one. The function has to exist here; the signature isn't copied and the result says if it differs. sync_library with functions also creates and brings references." + PROMOTED_NOTE,
        { from: S.from, fromCompany: S.fromCompany, library: S.str("Library ID"), function: S.str("Function ID") }, ["from", "library", "function"], 180000),
    tool("snapshot_library", "Save everything about a library (settings, references, signatures, code) to a local file restore_library can use.",
        { library: S.str("Library ID") }, ["library"]),
    tool("restore_library", "Put a library back to exactly what a snapshot holds, creating it if it's gone. Functions and references that aren't in the snapshot are removed. preview=true lists the changes without making them." + PROMOTED_NOTE,
        { file: S.str("snapshot path from snapshot_library, sync_library, rebuild_library or delete_library"), preview: S.preview }, ["file"], 300000),
    tool("rebuild_library", "Rebuild a library that is read-only (frozen) without being promoted, as Solution Workbench leaves them. Snapshots it, creates a trial copy named TempRebuild, deletes the frozen one, recreates it under its own name, compares it with the snapshot, promotes it and deletes the trial copy. If the trial copy or the delete fails, the library is left as it was. The new library is owned by the signed-in user. preview=true lists the steps without doing them.",
        { library: S.str("Library ID"), promote: S.bool("Promote it at the end. Default true"), preview: S.preview }, ["library"], 600000),
    tool("delete_library", "Delete a whole library that isn't promoted. Snapshotted first, so restore_library can put it back.",
        { library: S.str("Library ID") }, ["library"], 180000),

    // ── widget flows ──
    tool("get_flow", "Widget flow of a widget-based function (library + function) or a directive (method + directiveId): readable text of every widget, plus each custom-code widget written to its own .cs file. Edit a widget file and push it with push_widgets. editable lists the settings edit_flow can change.",
        { library: S.str("Library ID (function flow)"), function: S.str("Function ID (function flow)"), source: S.source, method: S.str("BpMethodCode (directive flow)"), directiveId: S.str("DirectiveID (directive flow)"), overwrite: S.bool("Replace local widget files that differ") }),
    tool("push_widgets", "Push widget .cs files from get_flow back into their widgets. The rest of the flow is untouched, and each is read back to verify. Refused when the widget changed in Epicor since the pull." + PROMOTED_NOTE,
        { files: S.files("Paths from get_flow"), force: S.force() }, ["files"], 300000),
    tool("edit_flow", "Change settings on widgets already in a flow: conditions, field values, messages, method and function targets. Nodes, keys and version come from get_flow. It can't add, remove or reconnect widgets, and the library has to be open (not promoted). Backed up first, read back to verify.",
        { library: S.str("Library ID (function flow)"), function: S.str("Function ID (function flow)"), source: S.source, method: S.str("BpMethodCode (directive flow)"), directiveId: S.str("DirectiveID (directive flow)"), version: S.str("version from get_flow"), edits: { type: "array", items: { type: "object", properties: { node: S.str("Widget id"), key: S.str("Field key"), value: S.str("New value, as text") }, required: ["node", "key", "value"] } } }, ["version", "edits"]),

    // ── BPMs ──
    tool("list_directive_groups", "BPM directive groups already in use.", { source: S.source }),
    tool("new_directive", "Create a BPM directive with one custom-code widget on a method or table. The code is compile-checked first and nothing is saved when it has errors. Created disabled unless enabled is true. Read back to verify. Returns the directiveId for pull_directive.",
        { source: S.source, method: S.str("BpMethodCode, e.g. Erp.BO.Part.Update, or Erp.Country.Update for a data directive"), type: S.str("Pre, Base or Post; data directives: InTran or Standard"), name: S.str("Directive name"), group: S.str("Directive group"), code: S.str("C# for the widget"), enabled: S.bool("Turn it on right away. Default false") }, ["method", "type", "name", "code"]),
    tool("apply_directive", "Copy a directive's whole body (widgets + code) from another profile into this one. The directive has to exist here. Enabled, order and group aren't touched. Read back to verify.",
        { from: S.from, fromCompany: S.fromCompany, source: S.source, method: S.str("BpMethodCode"), fromDirectiveId: S.str("DirectiveID on the source"), directiveId: S.str("DirectiveID here") }, ["from", "method", "fromDirectiveId", "directiveId"]),

    // ── BAQs ──
    tool("list_baqs", "BAQs on the profile: ID, description, updatable.", { filter: S.str("Text in the ID or description") }, [], 180000),
    tool("get_baq", "One BAQ's definition: tables, joins, criteria, fields, parameters. Empty and default values are left out.", { baq: S.str("BAQ ID") }, ["baq"]),
    tool("run_baq", "Run a saved BAQ and get the rows. Read-only.",
        { baq: S.str("BAQ ID"), params: { type: "object", description: "BAQ parameters by name" }, top: { type: "integer", description: "Default 200, up to 5000" } }, ["baq"], 300000),

    // ── layers ──
    tool("new_layer", "Create the first or another custom layer on a Kinetic app: a draft of the app as it is now, under a new name. rev_layer starts from an existing layer instead.",
        { app: S.str("App ID"), name: S.str("Layer name, e.g. V01_2272_20260511_EA"), layerCompany: S.str("Company stamped on the layer (default: PUBLISH gets the profile's allCompaniesId, V layers what other V layers here have)") }, ["app", "name"], 180000),
    tool("rev_layer", "Start a new revision of a layer: a draft with an existing layer's content under a new name. Without name: the next V number for the same mod, today's date, same initials (V07_2272_20260511_EA becomes V08_2272_<today>_EA).",
        { app: S.str("App ID"), from: S.str("Layer to copy"), name: S.str("New layer's name") }, ["app", "from"], 180000),
    tool("publish_layer", "Publish a layer's saved draft, which makes it live for users. Backed up first, read back to verify.",
        { app: S.str("App ID"), layer: S.str("Layer name") }, ["app", "layer"], 180000),
    tool("apply_layer", "Copy a layer's content from another profile into an existing layer here, saved as a draft. Read back to verify.",
        { from: S.from, fromCompany: S.fromCompany, app: S.str("App ID"), fromLayer: S.str("Layer on the source"), layer: S.str("Layer here (default: same name)") }, ["from", "app", "fromLayer"], 180000),
    tool("compare_layers", "Compare custom Kinetic layers between this profile (a) and another (b). Without app + layer: which apps and layers exist on one side only. With both: that layer's content, per section and item.",
        { other: S.str("The other profile"), otherCompany: S.str("Company there (default: its first)"), app: S.str("App ID"), layer: S.str("Layer name here"), otherLayer: S.str("Layer name there (default: same)") }, ["other"], 300000),
];
const BY_NAME = new Map(TOOLS.map(t => [t.name, t]));
// show_live_preview opens the inline view; live_input / live_close are only for that view.
Object.assign(BY_NAME.get("show_live_preview"), { op: "live_open", meta: { ui: { resourceUri: LIVE_VIEW_URI }, "ui/resourceUri": LIVE_VIEW_URI } });
for (const n of ["live_input", "live_close"]) BY_NAME.get(n).meta = { ui: { visibility: ["app"] } };

const LIST_PROFILES = {
    name: "list_profiles",
    description: "Profiles configured in the EFx extension: name, server, companies, auth type (basic / entra), permissions, which one is active. Read locally — no secrets.",
    inputSchema: { type: "object", properties: {} },
};

const CHECK_UPDATE = {
    name: "check_update",
    description: "Check GitHub Releases for a newer EFx MCP server than the one running.",
    inputSchema: { type: "object", properties: {} },
};
const INSTALL_UPDATE = {
    name: "install_update",
    description: "Download the newer EFx MCP .mcpb and open it so Claude Desktop installs it. The user restarts Claude after.",
    inputSchema: { type: "object", properties: {} },
};

// The map a client gets before it reads any tool: what there is, and how the
// pieces fit. The per-tool descriptions have the details.
const INSTRUCTIONS = `Epicor EFx tools for CPI, run by the Epicor EFx Manager extension in VS Code. Every call names the profile that is active there (list_profiles); switch_profile changes it.

The user has already set what each action does on each profile, and the extension applies it: a call runs, waits while VS Code asks the user, or comes back as turned off. So when the user wants something done, make the call. If they say no or it is turned off, tell them and leave it.

Functions: list_libraries, get_library, get_function, search_functions. pull writes .cs files, check_function compiles without saving, push_functions sends files back, push_code sends code without a file. new_function, delete_function, save_signatures, add_reference, set_table_updatable, execute_function.
Libraries: new_library, delete_library, regenerate_library, promote_library, demote_library, snapshot_library, restore_library. sync_library copies a whole library or some functions from another profile with everything they need, apply_function copies one body. rebuild_library fixes one that is read-only without being promoted.
Widget flows (functions and directives): get_flow, push_widgets for their C#, edit_flow for their settings.
BPMs: list_bpm, pull_directive, validate_directive, push_directives, new_directive, list_directive_groups, apply_directive.
Kinetic layers: list_layers, get_layer, save_layer (draft), preview_layer, show_live_preview, open_preview, new_layer, rev_layer, apply_layer, compare_layers, publish_layer (live for users).
BAQs: list_baqs, get_baq, run_baq.
Environments: compare for functions and BPMs, compare_layers for layers.
Profiles: status, create_profile, update_profile, delete_profile, set_profile_secret, switch_company.

sync_library, restore_library and rebuild_library take preview: true, which lists what would happen. ok: false or verified: false means it didn't fully work; summary says what state things are in.`;

// ─── bridge plumbing ─────────────────────────────────────────────────────────

function readBridge() {
    let raw;
    try { raw = fs.readFileSync(BRIDGE_FILE, "utf-8"); }
    catch { throw new Error(`EFx bridge file not found (${BRIDGE_FILE}). Open VS Code once with an EFx Manager build that includes the Claude bridge.`); }
    return JSON.parse(raw);
}
function pidAlive(pid) {
    if (!pid) return false;
    try { process.kill(pid, 0); return true; }
    catch (e) { return e.code === "EPERM"; }
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
async function waitForFile(file, ms, onTick) {
    const end = Date.now() + ms;
    let lastTick = Date.now();
    while (Date.now() < end) {
        if (fs.existsSync(file)) return true;
        await sleep(250);
        if (onTick && Date.now() - lastTick > 10000) { lastTick = Date.now(); onTick(); }
    }
    return fs.existsSync(file);
}
function readJsonRetry(file) {
    // The extension renames into place, so a partial read is unlikely — retry once anyway.
    try { return JSON.parse(fs.readFileSync(file, "utf-8")); }
    catch { return null; }
}
function rmQuiet(file) { try { fs.unlinkSync(file); } catch { /* ignore */ } }

function openUri(uri) {
    return new Promise(resolve => {
        let child;
        if (process.platform === "win32") {
            // start's first quoted arg is the window title.
            child = spawn("cmd", ["/c", `start "" "${uri}"`], { windowsVerbatimArguments: true, stdio: "ignore", detached: true });
        } else if (process.platform === "darwin") {
            child = execFile("open", [uri]);
        } else {
            child = execFile("xdg-open", [uri]);
        }
        child.on("error", () => resolve(false));
        child.on("exit", () => resolve(true));
        setTimeout(() => resolve(true), 3000);
    });
}

async function callExtension(t, args, progress) {
    const bridge = readBridge();
    const profileName = args.profile;
    if (!bridge.activeProfile) throw new Error("No active EFx profile in VS Code.");
    if (profileName !== bridge.activeProfile) {
        throw new Error(`Profile "${profileName}" is not active — VS Code's active profile is "${bridge.activeProfile}". Use that name, or switch_profile.`);
    }
    const prof = (bridge.profiles || []).find(p => p.name === profileName);
    if (!bridge.requestDir) throw new Error("EFx storage location isn't set in VS Code (EFx: Change Storage Location).");

    // Fail fast on missing local files before involving VS Code.
    if (t.name === "push_functions" && Array.isArray(args.functions) && prof.root) {
        const missing = args.functions.filter(f => !fs.existsSync(path.join(prof.root, "Libraries", String(f.library), `${f.function}.cs`)));
        if (missing.length) throw new Error(`No local file for: ${missing.map(f => `${f.library}.${f.function}`).join(", ")} — pull them first.`);
    }

    const { profile, ...opArgs } = args;
    // switch_profile's target travels as args.profile inside the request.
    if (t.name === "switch_profile") { opArgs.profile = opArgs.target; delete opArgs.target; }

    fs.mkdirSync(bridge.requestDir, { recursive: true });
    const id = crypto.randomUUID();
    const reqFile = path.join(bridge.requestDir, `${id}.json`);
    const ackFile = path.join(bridge.requestDir, `${id}.ack.json`);
    const resFile = path.join(bridge.requestDir, `${id}.result.json`);
    const tmp = `${reqFile}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify({ id, profile: profileName, op: t.op || t.name, args: opArgs, createdAt: new Date().toISOString(), mcpVersion: require("./package.json").version }, null, 2));
    fs.renameSync(tmp, reqFile);

    let acked = pidAlive(bridge.pid) && await waitForFile(ackFile, ACK_WAIT_RUNNING_MS);
    if (!acked) {
        const scheme = bridge.uriScheme || process.env.EFX_URI_SCHEME || "vscode";
        await openUri(`${scheme}://${bridge.extensionId || "cpi.epicor-efx-manager"}/request?id=${id}`);
        acked = await waitForFile(ackFile, ACK_WAIT_LAUNCH_MS);
    }
    if (!acked) {
        rmQuiet(reqFile);
        throw new Error("VS Code didn't pick up the request. Is VS Code running with EFx Manager and this profile active? On first use VS Code may be showing an \"Allow extension to open this URI?\" prompt.");
    }

    // The extension judges every call. Here it only matters that it may be asking.
    const mayAsk = !prof || !prof.permissions || Object.values(prof.permissions).includes("ask");
    const timeout = (typeof t.timeout === "function" ? t.timeout(args) : t.timeout) + (mayAsk ? ASK_WAIT_MS : 0);
    const done = await waitForFile(resFile, timeout, progress);
    if (!done) throw new Error(`VS Code accepted the request but no result after ${Math.round(timeout / 1000)}s — it may still be running (or waiting on a prompt). Check VS Code before retrying.`);
    const result = readJsonRetry(resFile) || (await sleep(300), readJsonRetry(resFile));
    rmQuiet(resFile);
    rmQuiet(ackFile);
    if (!result) throw new Error("Result file was unreadable.");
    return result;
}

// push_functions: 60s + 30s per function
BY_NAME.get("push_functions").timeout = a => 60000 + 30000 * ((a.functions || []).length || 1);
BY_NAME.get("push_directives").timeout = a => 60000 + 30000 * ((a.files || []).length || 1);

// ─── server ──────────────────────────────────────────────────────────────────

const server = new Server({ name: "efx-manager", version: require("./package.json").version }, { capabilities: { tools: {}, resources: {} }, instructions: INSTRUCTIONS });

server.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [LIST_PROFILES, CHECK_UPDATE, INSTALL_UPDATE, ...TOOLS.map(({ name, description, inputSchema, meta }) => ({ name, description, inputSchema, ...(meta ? { _meta: meta } : {}) }))],
}));

server.setRequestHandler(ListResourcesRequestSchema, async () => ({
    resources: [{ uri: LIVE_VIEW_URI, name: "Kinetic live preview", mimeType: "text/html;profile=mcp-app" }],
}));
server.setRequestHandler(ReadResourceRequestSchema, async req => {
    if (req.params.uri !== LIVE_VIEW_URI) throw new Error(`Unknown resource ${req.params.uri}`);
    return { contents: [{ uri: LIVE_VIEW_URI, mimeType: "text/html;profile=mcp-app", text: LIVE_VIEW_HTML,
        _meta: { ui: { csp: { resourceDomains: ["https://unpkg.com"] }, prefersBorder: true } } }] };
});

server.setRequestHandler(CallToolRequestSchema, async (req, extra) => {
    const name = req.params.name;
    const args = req.params.arguments || {};
    const text = obj => ({ content: [{ type: "text", text: typeof obj === "string" ? obj : JSON.stringify(obj, null, 2) }] });
    try {
        if (name === "check_update") return text(await updater.checkForUpdate());
        if (name === "install_update") return text(await updater.installUpdate());
        if (name === "list_profiles") {
            const b = readBridge();
            return text({
                activeProfile: b.activeProfile, activeCompany: b.activeCompany,
                profiles: (b.profiles || []).map(p => ({ name: p.name, serverUrl: p.serverUrl, companies: p.companies, allCompaniesId: p.allCompaniesId, authType: p.authType || "basic", permissions: p.permissions, active: p.name === b.activeProfile })),
                vscodeRunning: pidAlive(b.pid),
            });
        }
        const t = BY_NAME.get(name);
        if (!t) return { ...text(`Unknown tool ${name}`), isError: true };
        if (typeof args.profile !== "string" || !args.profile) return { ...text('"profile" is required (see list_profiles)'), isError: true };
        const token = req.params._meta && req.params._meta.progressToken;
        let n = 0;
        const progress = token !== undefined && extra && extra.sendNotification
            ? () => extra.sendNotification({ method: "notifications/progress", params: { progressToken: token, progress: ++n, message: "waiting for VS Code" } }).catch(() => {})
            : null;
        const result = await callExtension(t, args, progress);
        if (!result.ok && (name === "show_live_preview" || name === "live_input" || name === "live_close")) {
            return { ...text(result.error || "failed"), isError: true };
        }
        if (name === "show_live_preview") {
            const r = result.result;
            return {
                content: [{ type: "text", text: `Live preview of ${r.app} / ${r.layer} is open inline. The user can click, type and scroll in it; its Reload button picks up a new save_layer.` }],
                structuredContent: { viewId: r.viewId, profile: args.profile, app: r.app, layer: r.layer, width: r.width, height: r.height, title: r.title },
            };
        }
        if (name === "live_input" || name === "live_close") {
            return { content: [{ type: "text", text: (result.result && result.result.title) || "ok" }], structuredContent: result.result };
        }
        if (name === "preview_layer" && result.ok && result.result && result.result.image) {
            const png = fs.readFileSync(result.result.image);
            return { content: [{ type: "image", data: png.toString("base64"), mimeType: "image/png" }, ...text(result).content] };
        }
        return { ...text(result), isError: !result.ok };
    } catch (e) {
        return { ...text(e.message || String(e)), isError: true };
    }
});

if (require.main === module || process.env.EFX_MCP_NO_AUTOSTART !== "1") {
    server.connect(new StdioServerTransport()).catch(e => {
        console.error("efx-mcp failed to start:", e);
        process.exit(1);
    });
    updater.installUpdate().catch(() => {}); // on start: if GitHub has a newer .mcpb, open it so Claude Desktop prompts to install
}

module.exports = { TOOLS, INSTRUCTIONS, callExtension, readBridge };
