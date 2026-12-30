"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function (o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
        desc = { enumerable: true, get: function () { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function (o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function (o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function (o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function (o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const epicorClient_1 = require("./epicorClient");
const auth_1 = require("./auth");
const treeProvider_1 = require("./treeProvider");
const executePanel_1 = require("./executePanel");
const bpmClient_1 = require("./bpmClient");
const bpmTreeProvider_1 = require("./bpmTreeProvider");
const { openBpmWidgetPanel, createBpmHost, typeLabelOf } = require("./bpmWidgetPanel");
const { openEfxWidgetPanel, createEfxHost } = require("./efxWidgetPanel");
const { pushNodeCode } = require("./widgetPanel");
const efxBody_1 = require("./efxBody");
const updater_1 = require("./updater");
const kineticLayerClient_1 = require("./kineticLayerClient");
const { ComparePanel } = require("./comparePanel");
const { openFunctionSearch, clearSearchCache } = require("./searchQuickPick");
const { ClaudeBridge } = require("./claudeBridge");
const { ProfilePanel } = require("./profilePanel");
const claudeOps_1 = require("./claudeOps");
// Store pulled tablesets for push-back/debugging.
const pulledTablesets = new Map();
// Map open .cs files back to their library/function.
const fileMap = new Map();
// Files currently being saved by the push handler — prevents the onDidSaveTextDocument
// watcher from triggering a second push on the same file.
const pushInProgress = new Set();
let client = null;
let bpmClientInst = null;
let extensionContext = null;
let treeProvider;
let bpmTreeProvider;
let efxLibrariesView = null;
let bpmMethodsView = null;
let executeViewProvider = null;
function normalizeFsPath(filePath) {
    return String(filePath || "").toLowerCase();
}
function jsonStringLiteral(value) {
    return JSON.stringify(String(value));
}
function findMatchingRaw(raw, startIndex, openChar, closeChar) {
    let depth = 0;
    let inString = false;
    let escape = false;
    for (let i = startIndex; i < raw.length; i++) {
        const ch = raw[i];
        if (inString) {
            if (escape) {
                escape = false;
            }
            else if (ch === "\\") {
                escape = true;
            }
            else if (ch === "\"") {
                inString = false;
            }
            continue;
        }
        if (ch === "\"") {
            inString = true;
            continue;
        }
        if (ch === openChar) {
            depth++;
        }
        else if (ch === closeChar) {
            depth--;
            if (depth === 0) {
                return i;
            }
        }
    }
    return -1;
}
function findEfxFunctionRowBounds(rawTableset, libraryId, functionId) {
    const arrayProp = "\"EfxFunction\"";
    const propIndex = rawTableset.indexOf(arrayProp);
    if (propIndex < 0) {
        throw new Error("EfxFunction array not found in raw tableset");
    }
    const arrayStart = rawTableset.indexOf("[", propIndex);
    if (arrayStart < 0) {
        throw new Error("EfxFunction array start not found in raw tableset");
    }
    const arrayEnd = findMatchingRaw(rawTableset, arrayStart, "[", "]");
    if (arrayEnd < 0) {
        throw new Error("EfxFunction array end not found in raw tableset");
    }
    const libraryNeedle = "\"LibraryID\":" + jsonStringLiteral(libraryId);
    const functionNeedle = "\"FunctionID\":" + jsonStringLiteral(functionId);
    let cursor = arrayStart + 1;
    while (cursor < arrayEnd) {
        const objStart = rawTableset.indexOf("{", cursor);
        if (objStart < 0 || objStart > arrayEnd) {
            break;
        }
        const objEnd = findMatchingRaw(rawTableset, objStart, "{", "}");
        if (objEnd < 0 || objEnd > arrayEnd) {
            throw new Error("Malformed EfxFunction row object in raw tableset");
        }
        const row = rawTableset.slice(objStart, objEnd + 1);
        if (row.includes(libraryNeedle) && row.includes(functionNeedle)) {
            return { start: objStart, end: objEnd + 1, row };
        }
        cursor = objEnd + 1;
    }
    throw new Error(`EfxFunction row not found in raw tableset for ${libraryId}.${functionId}`);
}
function replaceJsonStringProperty(row, propName, newJsonStringLiteral) {
    const propNeedle = "\"" + propName + "\":";
    const propIndex = row.indexOf(propNeedle);
    if (propIndex < 0) {
        throw new Error(`${propName} property not found in target EfxFunction row`);
    }
    let valueStart = propIndex + propNeedle.length;
    while (/\s/.test(row[valueStart] || "")) {
        valueStart++;
    }
    if (row[valueStart] !== "\"") {
        throw new Error(`${propName} is not a JSON string in target EfxFunction row`);
    }
    let i = valueStart + 1;
    let escape = false;
    for (; i < row.length; i++) {
        const ch = row[i];
        if (escape) {
            escape = false;
            continue;
        }
        if (ch === "\\") {
            escape = true;
            continue;
        }
        if (ch === "\"") {
            break;
        }
    }
    if (i >= row.length) {
        throw new Error(`${propName} string did not terminate in target EfxFunction row`);
    }
    return row.slice(0, valueStart) + newJsonStringLiteral + row.slice(i + 1);
}
function markEfxFunctionDeleted(rawTableset, libraryId, functionId) {
    const bounds = findEfxFunctionRowBounds(rawTableset, libraryId, functionId);
    const newRow = replaceJsonStringProperty(bounds.row, "RowMod", JSON.stringify("D"));
    if (newRow === bounds.row) {
        throw new Error(`Target EfxFunction row did not change for ${libraryId}.${functionId}`);
    }
    const updated = rawTableset.slice(0, bounds.start) + newRow + rawTableset.slice(bounds.end);
    // Validate JSON syntax only.
    JSON.parse(updated);
    return updated;
}
// ── Generic helper: inject a new row JSON into a named array in raw tableset ──
function injectRowIntoArray(rawTableset, arrayName, newRowJson) {
    const needle = `"${arrayName}":[`;
    const arrayPropIdx = rawTableset.indexOf(needle);
    if (arrayPropIdx === -1) {
        throw new Error(`Array "${arrayName}" not found in raw tableset`);
    }
    const arrayStart = rawTableset.indexOf('[', arrayPropIdx);
    const arrayEnd = findMatchingRaw(rawTableset, arrayStart, '[', ']');
    if (arrayEnd < 0) {
        throw new Error(`Could not find end of "${arrayName}" array`);
    }
    const arrayContent = rawTableset.substring(arrayStart + 1, arrayEnd).trim();
    const sep = arrayContent.length > 0 ? ',' : '';
    return rawTableset.substring(0, arrayEnd) + sep + newRowJson + rawTableset.substring(arrayEnd);
}

// ── EfxRefTable row helpers ────────────────────────────────────────────────
function findEfxRefTableRowBounds(rawTableset, tableId) {
    const arrayProp = '"EfxRefTable"';
    const propIndex = rawTableset.indexOf(arrayProp);
    if (propIndex < 0) throw new Error("EfxRefTable array not found in raw tableset");
    const arrayStart = rawTableset.indexOf("[", propIndex);
    if (arrayStart < 0) throw new Error("EfxRefTable array start not found in raw tableset");
    const arrayEnd = findMatchingRaw(rawTableset, arrayStart, "[", "]");
    if (arrayEnd < 0) throw new Error("EfxRefTable array end not found in raw tableset");
    const tableNeedle = '"TableID":' + jsonStringLiteral(tableId);
    let cursor = arrayStart + 1;
    while (cursor < arrayEnd) {
        const objStart = rawTableset.indexOf("{", cursor);
        if (objStart < 0 || objStart > arrayEnd) break;
        const objEnd = findMatchingRaw(rawTableset, objStart, "{", "}");
        if (objEnd < 0 || objEnd > arrayEnd) throw new Error("Malformed EfxRefTable row object in raw tableset");
        const row = rawTableset.slice(objStart, objEnd + 1);
        if (row.includes(tableNeedle)) return { start: objStart, end: objEnd + 1, row };
        cursor = objEnd + 1;
    }
    throw new Error(`EfxRefTable row not found in raw tableset for ${tableId}`);
}
function setRawLibraryRowMod(rawTableset, rowMod) {
    const arrayPropIdx = rawTableset.indexOf('"EfxLibrary":[');
    if (arrayPropIdx < 0) throw new Error("EfxLibrary array not found in raw tableset");
    const arrayStart = rawTableset.indexOf("[", arrayPropIdx);
    const objStart = rawTableset.indexOf("{", arrayStart);
    if (objStart < 0) throw new Error("No EfxLibrary row found in raw tableset");
    const objEnd = findMatchingRaw(rawTableset, objStart, "{", "}");
    const objStr = rawTableset.slice(objStart, objEnd + 1);
    const patched = replaceJsonStringProperty(objStr, "RowMod", JSON.stringify(rowMod));
    return rawTableset.slice(0, objStart) + patched + rawTableset.slice(objEnd + 1);
}
function replaceJsonBoolProp(objStr, propName, newBool) {
    const needle = '"' + propName + '":';
    const propIdx = objStr.indexOf(needle);
    if (propIdx < 0) throw new Error(`${propName} not found in object`);
    let vStart = propIdx + needle.length;
    while (/\s/.test(objStr[vStart] || "")) vStart++;
    const isTrue = objStr.startsWith("true", vStart);
    const isFalse = objStr.startsWith("false", vStart);
    if (!isTrue && !isFalse) throw new Error(`${propName} is not a boolean in object`);
    const vEnd = vStart + (isTrue ? 4 : 5);
    return objStr.slice(0, vStart) + String(newBool) + objStr.slice(vEnd);
}
function markEfxRefTableUpdatable(rawTableset, tableId, updatable) {
    const bounds = findEfxRefTableRowBounds(rawTableset, tableId);
    let newRow = replaceJsonBoolProp(bounds.row, "Updatable", updatable);
    newRow = replaceJsonStringProperty(newRow, "RowMod", JSON.stringify("U"));
    let updated = rawTableset.slice(0, bounds.start) + newRow + rawTableset.slice(bounds.end);
    updated = setRawLibraryRowMod(updated, "U");
    JSON.parse(updated);
    return updated;
}

// ── Headless library operations ──────────────────────────────────────────────
// The tree commands collect input with prompts, then call these. The Claude
// bridge calls them directly. They throw on failure and never show UI.

function diagnosticsHaveErrors(diags) {
    return (diags || []).some(d => typeof d === 'object'
        ? (d.Severity ?? 2) >= 2
        : /\berror\b/i.test(String(d)));
}
function diagnosticsText(diags) {
    return (diags || []).map(d => typeof d === 'object' ? (d.ErrorText || d.Message || JSON.stringify(d)) : String(d));
}

// sigs: [{ ArgumentName, DataType, Response, Order }]
// Returns { diagnostics: string[], signaturesSaved, signatureError }.
async function coreCreateFunction(libraryId, functionId, description, sigs = []) {
    let rawTableset = await client.getLibraryRaw(libraryId);
    const emptyBody = JSON.stringify({ Code: "// New function\r\n", Usings: "" });
    const newFuncJson = JSON.stringify({
        LibraryID: libraryId,
        FunctionID: functionId,
        Description: description || null,
        Kind: 2,
        RequireTransaction: false,
        SingleRowMode: false,
        Private: false,
        Disabled: false,
        Invalid: false,
        Thumbnail: null,
        Body: emptyBody,
        Notes: null,
        SysRevID: 0,
        SysRowID: "00000000-0000-0000-0000-000000000000",
        BitFlag: 0,
        RowMod: "A"
    });
    rawTableset = injectRowIntoArray(rawTableset, 'EfxFunction', newFuncJson);
    const result = await client.applyChangesRaw(rawTableset);
    const diagnostics = diagnosticsText(result.diagnostics);

    let signaturesSaved = sigs.length === 0;
    let signatureError = null;
    if (sigs.length > 0) {
        // Retry — Epicor may not have committed the new function row by the
        // time we immediately call getLibraryRaw.
        for (let attempt = 0; attempt < 4 && !signaturesSaved; attempt++) {
            if (attempt > 0) await new Promise(r => setTimeout(r, 800 * attempt));
            try {
                await client.saveSignatures(libraryId, functionId, sigs);
                signaturesSaved = true;
            } catch (e) {
                signatureError = e.message;
            }
        }
    }
    treeProvider.invalidateCache(libraryId);
    await treeProvider.refresh();
    return { diagnostics, signaturesSaved, signatureError };
}

async function coreDeleteFunction(libraryId, functionId) {
    // Verify library isn't frozen — same guard as push.
    const tableset = await client.getLibrary(libraryId);
    const libraryRow = tableset && tableset.EfxLibrary && tableset.EfxLibrary[0];
    if (!libraryRow) {
        throw new Error(`Library ${libraryId} not found on server`);
    }
    if (libraryRow.Frozen === true) {
        throw new Error(libraryRow.Published
            ? `${libraryId} is promoted to production — demote it first (right-click the library → Demote from Production).`
            : `${libraryId} is locked/frozen in Epicor. Unfreeze it before deleting functions.`);
    }
    // Pull fresh raw tableset, mark function as deleted, send.
    const rawTableset = await client.getLibraryRaw(libraryId);
    const updatedRaw = markEfxFunctionDeleted(rawTableset, libraryId, functionId);
    const result = await client.applyChangesRaw(updatedRaw);
    if (diagnosticsHaveErrors(result.diagnostics)) {
        throw new Error(`Server rejected delete:\n${diagnosticsText(result.diagnostics).join('\n')}`);
    }
    pulledTablesets.delete(libraryId);
    // Drop fileMap entries so re-creating with the same name later works cleanly.
    for (const [k, v] of fileMap.entries()) {
        if (v && v.libraryId === libraryId && v.functionId === functionId) fileMap.delete(k);
    }
    treeProvider.invalidateCache(libraryId);
    await treeProvider.refresh();
}

// Returns diagnostics (string[]).
async function coreCreateLibrary(libraryId, description) {
    // Spliced into raw JSON — no whitespace, quotes or backslashes.
    if (!/^[^\s"\\]+$/.test(String(libraryId || ''))) {
        throw new Error('Library ID cannot be empty or contain spaces, quotes or backslashes');
    }
    let rawDefaults = await client.getDefaultsRaw();
    rawDefaults = rawDefaults.replace(/"LibraryID":"@library"/g, `"LibraryID":"${libraryId}"`);
    rawDefaults = rawDefaults.replace(/"OriginalID":"@library"/, `"OriginalID":"${libraryId}"`);
    rawDefaults = rawDefaults.replace(/"FunctionID":"@function"/, `"FunctionID":"__placeholder__"`);
    if (description) {
        // JSON-escape: a quote or backslash in the description must not break the tableset.
        rawDefaults = rawDefaults.replace(/"Description":null/, () => `"Description":${JSON.stringify(String(description))}`);
    }
    // Library RowMod → A
    rawDefaults = rawDefaults.replace(/("OriginalID":"[^"]*"[^}]*"RowMod":")(")/, '$1A$2');
    rawDefaults = rawDefaults.replace('"AllowCustomCodeFunctions":false', '"AllowCustomCodeFunctions":true');
    rawDefaults = rawDefaults.replace('"DirectDBAccess":0', '"DirectDBAccess":2');
    // Drop the placeholder function — create an empty library.
    const efxFuncStart = rawDefaults.indexOf('"EfxFunction":[');
    if (efxFuncStart !== -1) {
        const bracketStart = rawDefaults.indexOf('[', efxFuncStart);
        const bracketEnd = findMatchingRaw(rawDefaults, bracketStart, '[', ']');
        if (bracketEnd > bracketStart) {
            rawDefaults = rawDefaults.substring(0, bracketStart) + '[]' + rawDefaults.substring(bracketEnd + 1);
        }
    }
    const result = await client.applyChangesRaw(rawDefaults);
    await treeProvider.refresh();
    return diagnosticsText(result.diagnostics);
}

// kind: 'table' | 'service' | 'assembly' | 'library'. Returns diagnostics (string[]).
async function coreAddReference(libraryId, kind, value, opts = {}) {
    const base = { LibraryID: libraryId };
    let arrayName, row;
    if (kind === 'table') {
        if (!String(value).includes('.')) throw new Error('Table ID format must be NAMESPACE.TableName (e.g. ERP.Part)');
        arrayName = 'EfxRefTable'; row = { ...base, TableID: value, Updatable: !!opts.updatable };
    } else if (kind === 'service') {
        if (String(value).split(':').length < 3) throw new Error('Service ID format must be NAMESPACE:TYPE:Name (e.g. ERP:BO:Part)');
        arrayName = 'EfxRefService'; row = { ...base, ServiceID: value };
    } else if (kind === 'assembly') {
        if (!String(value).toLowerCase().endsWith('.dll')) throw new Error('Assembly must end in .dll');
        arrayName = 'EfxRefAssembly'; row = { ...base, Assembly: value };
    } else if (kind === 'library') {
        arrayName = 'EfxRefLibrary'; row = { ...base, LibraryRef: value, Mode: Number.isInteger(opts.mode) ? opts.mode : 0 };
    } else {
        throw new Error(`Unknown reference kind "${kind}"`);
    }
    let raw = await client.getLibraryRaw(libraryId);
    const newRow = JSON.stringify({ ...row, SysRevID: 0, SysRowID: '00000000-0000-0000-0000-000000000000', RowMod: 'A' });
    raw = injectRowIntoArray(raw, arrayName, newRow);
    const result = await client.applyChangesRaw(raw);
    treeProvider.invalidateCache(libraryId);
    treeProvider._onDidChangeTreeData.fire(undefined);
    return diagnosticsText(result.diagnostics);
}

async function coreSetTableUpdatable(libraryId, tableId, updatable) {
    const rawTableset = await client.getLibraryRaw(libraryId);
    const updatedRaw  = markEfxRefTableUpdatable(rawTableset, tableId, updatable);
    const result      = await client.applyChangesRaw(updatedRaw);
    if (diagnosticsHaveErrors(result.diagnostics)) {
        throw new Error(`Server rejected update:\n${diagnosticsText(result.diagnostics).join('\n')}`);
    }
    treeProvider.invalidateCache(libraryId);
    treeProvider._onDidChangeTreeData.fire(undefined);
}

async function saveOpenDocumentIfDirty(filePath) {
    const normalized = normalizeFsPath(filePath);
    const doc = vscode.workspace.textDocuments.find(d => d.uri && normalizeFsPath(d.uri.fsPath) === normalized);
    if (doc && doc.isDirty) {
        pushInProgress.add(normalized);
        try {
            const saved = await doc.save();
            if (!saved) {
                throw new Error(`Could not save ${filePath}`);
            }
        } finally {
            pushInProgress.delete(normalized);
        }
    }
}
function severityFromCode(code) {
    if (code === 1) return vscode.DiagnosticSeverity.Warning;
    if (code === 0) return vscode.DiagnosticSeverity.Hint;
    return vscode.DiagnosticSeverity.Error;
}
function stripGeneratedHeader(fileContent) {
    return stripGeneratedHeaderInfo(fileContent).content;
}

// Returns { content, lineOffset } where lineOffset is the number of lines the
// header strip removed. Compiler diagnostics are positioned against the
// STRIPPED code, so every editor squiggle must be shifted down by lineOffset.
function stripGeneratedHeaderInfo(fileContent) {
    const lines = fileContent.split(/\r?\n/);

    // Only strip a header this extension wrote. The file must START with a
    // generated comment line ("// EFx Function:" or "// BPM Directive:") and
    // the divider must appear inside that leading comment block. A divider
    // comment in user code (e.g. "// ----- Helpers -----") must never trigger
    // stripping — that would silently truncate everything above it on push.
    if (!/^\/\/ (EFx Function|BPM Directive):/.test(lines[0] || "")) {
        return { content: fileContent, lineOffset: 0 };
    }

    const isMarker = line =>
        line.startsWith("// ─────") ||
        line.startsWith("// -----");

    let markerIndex = -1;
    for (let i = 0; i < lines.length; i++) {
        if (isMarker(lines[i])) { markerIndex = i; break; }
        // Still inside the header block? Only comment or blank lines qualify.
        if (!lines[i].startsWith("//") && lines[i].trim() !== "") break;
    }

    if (markerIndex < 0) {
        return { content: fileContent, lineOffset: 0 };
    }

    const markerLine = lines[markerIndex];

    // If real code/comment was accidentally glued to the marker line,
    // preserve whatever comes after the marker.
    const gluedUnicode = markerLine.indexOf("// ─────────────────────────────────────");
    const gluedAscii = markerLine.indexOf("// --------------------------------------------------");

    let gluedRemainder = "";

    if (gluedUnicode >= 0) {
        gluedRemainder = markerLine
            .slice(gluedUnicode + "// ─────────────────────────────────────".length)
            .trimStart();
    }
    else if (gluedAscii >= 0) {
        gluedRemainder = markerLine
            .slice(gluedAscii + "// --------------------------------------------------".length)
            .trimStart();
    }

    let remainingLines = lines.slice(markerIndex + 1);

    if (gluedRemainder) {
        // The glued text becomes a new first line replacing the marker line,
        // so only markerIndex lines were actually removed.
        return { content: [gluedRemainder, ...remainingLines].join("\n"), lineOffset: markerIndex };
    }

    // Pull writes a blank separator line after the marker. Leaving it on the
    // code made every pull/push round trip add one leading blank line on the
    // server — drop all leading blank lines (and count them for diagnostics).
    let blank = 0;
    while (blank < remainingLines.length && remainingLines[blank].trim() === "") blank++;
    remainingLines = remainingLines.slice(blank);

    return { content: remainingLines.join("\n"), lineOffset: markerIndex + 1 + blank };
}
function normalizeCodeForCompare(code) {
    return efxBody_1.normalizeCode(code);
}
function formatBOUpdErrors(errors) {
    if (!errors || errors.length === 0) {
        return "";
    }

    return errors.map((e, index) => {
        const level = e.ErrorLevel !== undefined ? `Level ${e.ErrorLevel}` : "Error";
        const type = e.ErrorType ? ` (${e.ErrorType})` : "";
        const table = e.TableName ? `\nTable: ${e.TableName}` : "";
        const text = e.ErrorText || e.Message || JSON.stringify(e);

        return `${index + 1}. ${level}${type}${table}\n${text}`;
    }).join("\n\n");
}
const OLD_EXTENSION_ID = "micah-bragg.epicor-efx-manager";
function activate(context) {
    // 1.0.8 moved the publisher (micah-bragg → cpi). An old copy left installed
    // registers the same commands and views, so don't start next to it.
    if (vscode.extensions.getExtension(OLD_EXTENSION_ID)) {
        vscode.window.showWarningMessage(
            "EFx Manager has a new publisher. Uninstall the old copy to finish updating — profiles carry over; passwords and API keys need re-entering once.",
            { modal: false },
            "Uninstall old copy"
        ).then(async (choice) => {
            if (choice !== "Uninstall old copy") return;
            try {
                await vscode.commands.executeCommand("workbench.extensions.uninstallExtension", OLD_EXTENSION_ID);
            }
            catch (e) {
                vscode.window.showErrorMessage(`EFx: Couldn't uninstall the old copy (${e.message}). Remove "${OLD_EXTENSION_ID}" from the Extensions view.`);
                return;
            }
            const r = await vscode.window.showInformationMessage("EFx: Old copy removed. Reload to finish.", "Reload");
            if (r === "Reload") vscode.commands.executeCommand("workbench.action.reloadWindow");
        });
        return;
    }
    auth_1.init(context);
    extensionContext = context;
    treeProvider = new treeProvider_1.EfxTreeProvider(null);
    efxLibrariesView = vscode.window.createTreeView("efxLibraries", { treeDataProvider: treeProvider });
    context.subscriptions.push(efxLibrariesView);
    bpmTreeProvider = new bpmTreeProvider_1.BpmTreeProvider(null);
    bpmMethodsView = vscode.window.createTreeView("bpmMethods", { treeDataProvider: bpmTreeProvider });
    context.subscriptions.push(bpmMethodsView);
    // Execute UI — a single reusable webview view hosted in the bottom panel.
    executeViewProvider = new executePanel_1.ExecuteViewProvider();
    context.subscriptions.push(vscode.window.registerWebviewViewProvider("efxExecuteView", executeViewProvider, {
        webviewOptions: { retainContextWhenHidden: true },
    }));
    // Try to initialize client from settings + secrets. The Claude bridge waits
    // on this so a request that cold-starts VS Code doesn't run unconnected.
    const clientReady = initClient(context).catch(err => console.error("EFx: initClient failed", err));
    clientReady.then(() => updateViewDescriptions());
    // ── Auto-update: check GitHub releases on startup + manual command ──
    updater_1.registerUpdateCommand(context);
    updater_1.checkForUpdatesOnStartup(context);
    // -- Manage Profiles (entry point — also aliased as Configure Connection) --
    const manageProfilesHandler = async () => {
        await openProfileManager(context);
    };
    context.subscriptions.push(vscode.commands.registerCommand("efx.manageProfiles", manageProfilesHandler));
    // -- Sign In (Entra profiles). The only interactive Microsoft sign-in. --
    context.subscriptions.push(vscode.commands.registerCommand("efx.signIn", async (profileName) => {
        const name = typeof profileName === "string" && profileName ? profileName : getActiveProfileName();
        const profile = getProfiles().find(p => p.name === name);
        if (!profile) {
            vscode.window.showWarningMessage("EFx: No active profile to sign in to.");
            return false;
        }
        try {
            const account = await auth_1.signIn(profile);
            vscode.window.showInformationMessage(`EFx: Signed in to "${name}" as ${account}.`);
            if (name === getActiveProfileName()) await activateProfile(context, name);
            return true;
        }
        catch (e) {
            vscode.window.showErrorMessage(`EFx: Sign-in for "${name}" failed — ${e.message}`);
            return false;
        }
    }));
    // -- Sign Out (Entra profiles): forget the stored sign-in on this machine. --
    context.subscriptions.push(vscode.commands.registerCommand("efx.signOut", async (profileName) => {
        const name = typeof profileName === "string" && profileName ? profileName : getActiveProfileName();
        const profile = getProfiles().find(p => p.name === name);
        if (!profile || auth_1.authTypeOf(profile) !== "entra") {
            vscode.window.showInformationMessage(`EFx: "${name || "(none)"}" isn't an Entra profile — nothing to sign out of.`);
            return;
        }
        try {
            await auth_1.signOut(profile);
            vscode.window.showInformationMessage(`EFx: Signed out of "${name}".`);
        }
        catch (e) {
            vscode.window.showErrorMessage(`EFx: Sign-out failed — ${e.message}`);
        }
    }));
    // -- Profile Settings panel for the active profile (or a new one if none) --
    context.subscriptions.push(vscode.commands.registerCommand("efx.profileSettings", () => {
        openProfilePanel(context, getActiveProfileName() || null);
    }));
    // Keep configureConnection as alias for backwards compat / discoverability
    context.subscriptions.push(vscode.commands.registerCommand("efx.configureConnection", manageProfilesHandler));
    // -- Switch Profile --
    context.subscriptions.push(vscode.commands.registerCommand("efx.switchProfile", async () => {
        await switchActiveProfile(context);
    }));
    // -- Switch Company --
    context.subscriptions.push(vscode.commands.registerCommand("efx.switchCompany", async () => {
        await switchActiveCompany(context);
    }));
    // -- Change Storage Location --
    context.subscriptions.push(vscode.commands.registerCommand("efx.changeStorageLocation", async () => {
        await vscode.workspace.getConfiguration('efx').update('storageLocation', "", vscode.ConfigurationTarget.Global);
        const base = await getBaseStorageDir();
        if (base) {
            vscode.window.showInformationMessage(`EFx: Storage location changed to ${base}`);
        }
    }));
    // -- Refresh Libraries --
    context.subscriptions.push(vscode.commands.registerCommand("efx.refreshLibraries", async () => {
        if (!client) {
            vscode.window.showWarningMessage("EFx: Configure connection first");
            return;
        }
        clearSearchCache();
        await treeProvider.refresh();
    }));
    // -- Pull Function --
    context.subscriptions.push(vscode.commands.registerCommand("efx.pullFunction", async (node) => {
        if (!client || !node) {
            return;
        }
        const libraryId = node.libraryId;
        const functionId = node.func.FunctionID;
        await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Pulling ${functionId}...` }, async () => {
            try {
                // Always get fresh tableset.
                treeProvider.invalidateCache(libraryId);
                const tableset = await treeProvider.getLibraryTableset(libraryId);
                if (!tableset) {
                    return;
                }
                // Cache for debugging/back-reference only. Do not send parsed tablesets back.
                pulledTablesets.set(libraryId, tableset);
                const funcRow = tableset.EfxFunction.find(f => f.FunctionID === functionId);
                if (!funcRow) {
                    vscode.window.showErrorMessage(`Function ${functionId} not found`);
                    return;
                }
                // Widget-based functions keep their logic in flow XAML, not in
                // Code/Usings. A flow that is nothing but one custom-code widget
                // is still just C#, so it opens as a file; anything richer needs
                // the graph.
                const body = efxBody_1.describeBody(funcRow.Body);
                if (body.unparsedFlow) {
                    vscode.window.showErrorMessage(
                        `EFx: ${functionId} has a widget body this extension can't read. Run "EFx: DEV: Dump Function Bodies" for ${libraryId} and share the output — pulling it as C# would corrupt the function.`);
                    return;
                }
                if (body.kind === "flow" && !body.flow.onlyCustomCode) {
                    await openEfxWidgetPanel(context, client, libraryId, functionId, funcRow.Body);
                    return;
                }
                const widgetNodeId = body.kind === "flow" ? body.flow.codeNodes[0].id : null;
                const code = widgetNodeId ? body.flow.codeNodes[0].code : body.code;
                const usings = body.usings;
                // Write to the profile-scoped storage folder (not the open workspace).
                const efxDir = await getEfxDir();
                if (!efxDir) {
                    vscode.window.showWarningMessage("EFx: Storage location not set — pull cancelled.");
                    return;
                }
                const libDir = path.join(efxDir, libraryId);
                fs.mkdirSync(libDir, { recursive: true });
                const filePath = path.join(libDir, `${functionId}.cs`);
                // Write header comment with metadata.
                const header = [
                    `// EFx Function: ${libraryId}.${functionId}`,
                    `// Pulled: ${new Date().toISOString()}`,
                    usings ? `// Usings: ${usings}` : "",
                    widgetNodeId ? `// Widget: ${widgetNodeId}` : "",
                    "// --------------------------------------------------",
                    "",
                ].filter(l => l !== "").join("\n");
                fs.writeFileSync(filePath, header.replace(/\s*$/, "") + "\n\n" + code, "utf-8");
                recordBase(filePath, code);
                fileMap.set(normalizeFsPath(filePath), { libraryId, functionId, widgetNodeId });
                // Open in editor.
                const doc = await vscode.workspace.openTextDocument(filePath);
                await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
                vscode.window.showInformationMessage(`EFx: Pulled ${libraryId}.${functionId}`);
            }
            catch (err) {
                vscode.window.showErrorMessage(`EFx Pull failed: ${err.message}`);
            }
        });
    }));
    // -- Pull functions into the storage folder --------------------------------
    // Same layout and header as Pull Function: <storage>/<profile>/Libraries/<lib>/.
    // Code functions -> <fn>.cs (pushable as usual). Widget flows -> <fn>.widgets.txt,
    // a read-only canonical view of the flow (nodes, settings, code inline).
    const PULL_SEP = "// --------------------------------------------------";

    // Tableset of one library -> files to write (pure; no disk, no UI).
    function buildLibraryFiles(libraryId, tableset, stamp) {
        const { directiveToCanonicalText } = require("./widgetXaml");
        const files = [], skipped = [];
        for (const fn of (tableset && tableset.EfxFunction) || []) {
            if (fn.LibraryID && fn.LibraryID !== libraryId) continue;
            const functionId = fn.FunctionID;
            const body = efxBody_1.describeBody(fn.Body);
            if (body.unparsedFlow) {
                skipped.push(`${libraryId}.${functionId} (widget body this extension can't read)`);
                continue;
            }
            if (body.kind === "flow" && !body.flow.onlyCustomCode) {
                const header = [`// EFx Function: ${libraryId}.${functionId}`, `// Pulled: ${stamp}`,
                    "// Widget flow — read-only view; edit in the widget panel", PULL_SEP, ""].join("\n");
                files.push({ libraryId, functionId, file: `${functionId}.widgets.txt`, pushable: false,
                    content: header + "\n" + (directiveToCanonicalText(body.xaml) || body.xaml) });
                continue;
            }
            const widgetNodeId = body.kind === "flow" ? body.flow.codeNodes[0].id : null;
            const code = widgetNodeId ? body.flow.codeNodes[0].code : body.code;
            const usings = body.usings;
            const header = [
                `// EFx Function: ${libraryId}.${functionId}`,
                `// Pulled: ${stamp}`,
                usings ? `// Usings: ${usings}` : "",
                widgetNodeId ? `// Widget: ${widgetNodeId}` : "",
                PULL_SEP,
                "",
            ].filter(l => l !== "").join("\n");
            files.push({ libraryId, functionId, file: `${functionId}.cs`, pushable: true, widgetNodeId,
                content: header.replace(/\s*$/, "") + "\n\n" + code });
        }
        return { files, skipped };
    }

    // Write pulled files under efxDir/<lib>/. Never clobbers local work: open
    // files with unsaved edits are skipped; saved files whose code differs from
    // Epicor are asked about once (policy 'ask'), kept ('keep') or overwritten
    // ('overwrite' — headless callers). Returns { written, skipped } or null if cancelled.
    async function writePulledFiles(efxDir, files, skipped, policy = "ask") {
        const codeOnly = text => {
            const t = String(text).replace(/\r\n/g, "\n");
            const i = t.indexOf(PULL_SEP);
            return (i >= 0 ? t.slice(t.indexOf("\n", i) + 1) : t).trim();
        };
        const pathOf = f => path.join(efxDir, f.libraryId, f.file);
        const openDirty = new Set(vscode.workspace.textDocuments.filter(d => d.isDirty).map(d => normalizeFsPath(d.uri.fsPath)));
        const dirty = files.filter(f => openDirty.has(normalizeFsPath(pathOf(f))));
        for (const f of dirty) skipped.push(`${f.libraryId}.${f.functionId} (open with unsaved changes)`);
        files = files.filter(f => !dirty.includes(f));
        const differs = files.filter(f => {
            const p = pathOf(f);
            if (!fs.existsSync(p)) return false;
            try { return codeOnly(fs.readFileSync(p, "utf-8")) !== codeOnly(f.content); } catch { return false; }
        });
        if (differs.length) {
            const names = differs.map(f => `${f.libraryId}.${f.functionId}`);
            const list = names.slice(0, 15).join(", ") + (names.length > 15 ? `, +${names.length - 15} more` : "");
            const pick = policy === "overwrite" ? "Overwrite"
                : policy === "keep" ? "Keep Local Copies"
                : await vscode.window.showWarningMessage(
                    `${differs.length} local file(s) differ from Epicor (unpushed edits?): ${list}`,
                    { modal: true }, "Overwrite", "Keep Local Copies");
            if (!pick) return null;
            if (pick === "Keep Local Copies") {
                files = files.filter(f => !differs.includes(f));
                for (const f of differs) skipped.push(`${f.libraryId}.${f.functionId} (kept local copy)`);
            }
        }
        for (const f of files) {
            const filePath = pathOf(f);
            fs.mkdirSync(path.dirname(filePath), { recursive: true });
            fs.writeFileSync(filePath, f.content, "utf-8");
            recordBase(filePath, stripGeneratedHeader(f.content));
            if (f.pushable) fileMap.set(normalizeFsPath(filePath), { libraryId: f.libraryId, functionId: f.functionId, widgetNodeId: f.widgetNodeId });
        }
        return { written: files, skipped };
    }

    async function reportPull(what, result, revealDir) {
        const { written, skipped } = result;
        const libs = new Set(written.map(f => f.libraryId)).size;
        const msg = `EFx: Pulled ${written.length} function(s) from ${what}${libs > 1 ? ` (${libs} libraries)` : ""}`
            + (skipped.length ? ` — skipped ${skipped.length}: ${skipped.slice(0, 10).join("; ")}${skipped.length > 10 ? "; ..." : ""}` : "");
        const act = await (skipped.length ? vscode.window.showWarningMessage : vscode.window.showInformationMessage)(msg, "Reveal in Finder", "Copy Path");
        if (act === "Reveal in Finder") await vscode.commands.executeCommand("revealFileInOS", vscode.Uri.file(revealDir));
        else if (act === "Copy Path") await vscode.env.clipboard.writeText(revealDir);
    }

    // Every library's files (bulk GetLibraries in chunks of 20, one-by-one fallback).
    // Pure fetch + build, no disk writes. Returns { files, skipped, libCount, cancelled }.
    async function collectAllLibraryFiles(onProgress = () => {}, isCancelled = () => false) {
        const files = [], skipped = [];
        const libs = treeProvider.libraries && treeProvider.libraries.length ? treeProvider.libraries : await client.getLibraryList();
        const ids = [...new Set(libs.map(l => l.LibraryID))].sort();
        const stamp = new Date().toISOString();
        const CHUNK = 20;
        for (let i = 0; i < ids.length; i += CHUNK) {
            if (isCancelled()) return { files, skipped, libCount: ids.length, cancelled: true };
            const chunk = ids.slice(i, i + CHUNK);
            onProgress(`${Math.min(i + CHUNK, ids.length)} / ${ids.length} libraries`, (chunk.length / ids.length) * 100);
            let byLib = null;
            try {
                const raw = await client.request(client.getDesignerUrl("GetLibraries"), { libraryIds: chunk });
                const ts = raw && typeof raw === "object" ? (raw.returnObj || raw) : null;
                if (ts && Array.isArray(ts.EfxFunction)) {
                    byLib = new Map(chunk.map(id => [id, { EfxFunction: [] }]));
                    for (const fn of ts.EfxFunction) if (byLib.has(fn.LibraryID)) byLib.get(fn.LibraryID).EfxFunction.push(fn);
                }
            }
            catch { /* fall back to one call per library below */ }
            for (const id of chunk) {
                let ts = byLib ? byLib.get(id) : null;
                if (!ts) {
                    try { ts = await client.getLibrary(id); }
                    catch (e) { skipped.push(`${id} (could not load: ${e.message})`); continue; }
                }
                const built = buildLibraryFiles(id, ts, stamp);
                files.push(...built.files); skipped.push(...built.skipped);
            }
        }
        return { files, skipped, libCount: ids.length, cancelled: false };
    }

    // Right-click a library: just that library.
    context.subscriptions.push(vscode.commands.registerCommand("efx.pullLibrary", async (node) => {
        if (!client || !node?.library) {
            return;
        }
        const libraryId = node.library.LibraryID;
        const efxDir = await getEfxDir();
        if (!efxDir) {
            vscode.window.showWarningMessage("EFx: Storage location not set — pull cancelled.");
            return;
        }
        let built;
        try {
            built = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Pulling ${libraryId}...` }, async () => {
                treeProvider.invalidateCache(libraryId);
                const tableset = await treeProvider.getLibraryTableset(libraryId);
                if (!tableset) throw new Error(`Library ${libraryId} not found`);
                pulledTablesets.set(libraryId, tableset);
                return buildLibraryFiles(libraryId, tableset, new Date().toISOString());
            });
        }
        catch (err) {
            vscode.window.showErrorMessage(`EFx Pull failed: ${err.message}`);
            return;
        }
        const result = await writePulledFiles(efxDir, built.files, built.skipped);
        if (result) await reportPull(libraryId, result, path.join(efxDir, libraryId));
    }));

    // Every library in the tree, in one go (bulk GetLibraries in chunks).
    context.subscriptions.push(vscode.commands.registerCommand("efx.pullAllLibraries", async () => {
        if (!client) {
            vscode.window.showWarningMessage("EFx: Configure connection first");
            return;
        }
        const efxDir = await getEfxDir();
        if (!efxDir) {
            vscode.window.showWarningMessage("EFx: Storage location not set — pull cancelled.");
            return;
        }
        let files = [], skipped = [];
        let libCount = 0;
        try {
            const done = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: "Pulling all libraries", cancellable: true }, async (progress, token) => {
                const all = await collectAllLibraryFiles(
                    (message, increment) => progress.report({ message, increment }),
                    () => token.isCancellationRequested);
                ({ files, skipped, libCount } = all);
                return !all.cancelled;
            });
            if (!done) { vscode.window.showInformationMessage("EFx: Pull all cancelled — nothing written."); return; }
        }
        catch (err) {
            vscode.window.showErrorMessage(`EFx Pull failed: ${err.message}`);
            return;
        }
        const result = await writePulledFiles(efxDir, files, skipped);
        if (result) await reportPull(`all ${libCount} libraries`, result, efxDir);
    }));
    // -- Push Function --
    // Returns { ok, libraryId, functionId, message, errors, diagnostics } on every
    // path so callers (Claude bridge) get the outcome; button/tree/auto-push ignore it.
    context.subscriptions.push(vscode.commands.registerCommand("efx.pushFunction", async (node, skipConfirm = false) => {
        let libraryId = node?.libraryId;
        let functionId = node?.func?.FunctionID;
        let filePath;
        let lastErrors = [];
        let lastDiagnostics = [];
        const outcome = (ok, message) => {
            if (ok && filePath) recordBaseFromFile(filePath);
            return {
                ok, libraryId, functionId, message,
                errors: ok ? [] : (lastErrors.length ? lastErrors : [message]),
                diagnostics: lastDiagnostics,
            };
        };
        if (!client) {
            return outcome(false, "EFx: Not connected");
        }
        if (node) {
            const efxDir = await getEfxDir();
            if (!efxDir) {
                vscode.window.showWarningMessage("EFx: Storage location not set — push cancelled.");
                return outcome(false, "EFx: Storage location not set — push cancelled.");
            }
            filePath = path.join(efxDir, libraryId, `${functionId}.cs`);
        }
        else {
            // Try current editor.
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage("EFx: No active file to push");
                return outcome(false, "EFx: No active file to push");
            }
            filePath = editor.document.uri.fsPath;
            const mapping = await resolveMapping(filePath);
            if (!mapping) {
                vscode.window.showWarningMessage("EFx: This file is not a pulled EFx function");
                return outcome(false, "EFx: This file is not a pulled EFx function");
            }
            if (mapping.isWidgetCode) {
                libraryId = mapping.libraryId;
                functionId = mapping.functionId;
                const w = await pushWidgetCodeFile(filePath, mapping);
                return outcome(!!w?.ok, w?.message || "Widget push finished");
            }
            libraryId = mapping.libraryId;
            functionId = mapping.functionId;
        }
        if (!filePath || !fs.existsSync(filePath)) {
            vscode.window.showErrorMessage("EFx: File not found. Pull the function first.");
            return outcome(false, "EFx: File not found. Pull the function first.");
        }
        if (!skipConfirm) {
            const confirm = await vscode.window.showWarningMessage(`Push ${functionId} to ${libraryId}?`, { modal: true }, "Push");
            if (confirm !== "Push") {
                return outcome(false, "Push cancelled");
            }
        }
        return await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: `Pushing ${functionId}...` },
            async () => {
                try {
                    // Make tree/context-menu push read the latest editor buffer, not stale disk.
                    await saveOpenDocumentIfDirty(filePath);

                    // Fetch a fresh parsed tableset for current metadata/Usings.
                    // The wrapper pulls the final live tableset server-side before applying changes,
                    // so the extension no longer posts raw ApplyChangesWithDiagnostics for function saves.
                    // Reuse the tree cache when present — every mutation path calls
                    // invalidateCache(), so a hit is current enough for the Frozen
                    // check and Usings (and the wrapper still fetches live anyway).
                    const freshTableset = treeProvider.libraryCache.get(libraryId)
                        || await client.getLibrary(libraryId);

                    const libraryRow = freshTableset.EfxLibrary && freshTableset.EfxLibrary[0];
                    if (!libraryRow) {
                        throw new Error(`Library ${libraryId} not found on server`);
                    }

                    if (libraryRow.Frozen === true) {
                        const reason = libraryRow.Published
                            ? `${libraryId} is promoted to production — demote it first (right-click the library → Demote from Production).`
                            : `${libraryId} is locked/frozen in Epicor. Unfreeze it before editing.`;
                        throw new Error(reason);
                    }

                    // Read edited code.
                    const strippedPush = stripGeneratedHeaderInfo(fs.readFileSync(filePath, "utf-8"));
                    const fileContent = strippedPush.content;
                    const headerOffset = strippedPush.lineOffset;

                    // Find function row.
                    const funcRow = freshTableset.EfxFunction.find(f => f.FunctionID === functionId);
                    if (!funcRow) {
                        throw new Error(`Function ${functionId} not found on server`);
                    }

                    // Widget-based function: the C# lives in a custom-code widget
                    // inside the flow XAML, so the Code/Usings wrapper save would
                    // wipe the flow. Write it back into the widget instead.
                    const bodyDesc = efxBody_1.describeBody(funcRow.Body);
                    if (bodyDesc.unparsedFlow) {
                        throw new Error(`${functionId} has a widget body this extension can't read — refusing to overwrite it with C#.`);
                    }
                    if (bodyDesc.kind === "flow") {
                        const mapping = await resolveMapping(filePath);
                        const nodeId = mapping?.widgetNodeId
                            || (bodyDesc.flow.codeNodes.length === 1 ? bodyDesc.flow.codeNodes[0].id : null);
                        if (!nodeId) {
                            throw new Error(`${functionId} has ${bodyDesc.flow.codeNodes.length} custom-code widgets — edit them from the widget graph.`);
                        }
                        const host = createEfxHost(client, libraryId, functionId, funcRow.Body);
                        await pushNodeCode(host, nodeId, fileContent);

                        // Verify against the server copy, same as the code path.
                        const verifyTs = await client.getLibrary(libraryId);
                        const verifyRow = verifyTs.EfxFunction.find(f => f.FunctionID === functionId);
                        const verifyNode = efxBody_1.describeBody(verifyRow?.Body).flow?.codeNodes
                            .find(n => n.id === nodeId);
                        if (!verifyNode || normalizeCodeForCompare(verifyNode.code) !== normalizeCodeForCompare(fileContent)) {
                            throw new Error("EFx Push verification failed: server widget code does not match editor text.");
                        }

                        efxDiagnostics.set(vscode.Uri.file(filePath), []);
                        vscode.window.showInformationMessage(`EFx: Verified save of ${libraryId}.${functionId} (widget ${nodeId})`);
                        treeProvider.invalidateCache(libraryId);
                        clearSearchCache();
                        return outcome(true, `Verified save of ${libraryId}.${functionId} (widget ${nodeId})`);
                    }

                    // Preserve existing Usings while replacing only Code.
                    const existing = epicorClient_1.EpicorClient.extractCode(funcRow.Body);

                    const result = await client.validateFunctionViaWrapper(
                        libraryId,
                        functionId,
                        fileContent,
                        existing.usings,
                        'Utilities',
                        'ApplyChangesWithDiagnostics'
                    );

                    const uri = vscode.Uri.file(filePath);

                    if (!result.saved) {
                        const diagnostics = result.diagnostics || result.errors || [];
                        lastErrors = (result.errors || []).map(String);
                        lastDiagnostics = diagnostics.map(d => (typeof d === 'object' && d !== null)
                            ? { line: d.Line != null ? d.Line + headerOffset : null, column: d.Column ?? null, severity: d.Severity ?? 2, message: [d.Code, d.Message].filter(Boolean).join(': ') || String(d) }
                            : { line: null, column: null, severity: 2, message: String(d) });
                        if (diagnostics.length > 0) {
                            const vsDiags = diagnostics.map(d => {
                                if (typeof d === 'object' && d !== null) {
                                    // Compiler positions are relative to the stripped
                                    // code — shift down by the removed header lines.
                                    const line = Math.max(0, (d.Line ?? 1) - 1) + headerOffset;
                                    const col = Math.max(0, (d.Column ?? 1) - 1);
                                    const msg = [d.Code, d.Message].filter(Boolean).join(': ') || String(d);
                                    return new vscode.Diagnostic(
                                        new vscode.Range(line, col, line, col + 1),
                                        msg,
                                        vscode.DiagnosticSeverity.Error
                                    );
                                }
                                return new vscode.Diagnostic(
                                    new vscode.Range(0, 0, 0, 1),
                                    String(d),
                                    vscode.DiagnosticSeverity.Error
                                );
                            });
                            efxDiagnostics.set(uri, vsDiags);
                        }
                        throw new Error(result.errors?.[0] || result.outMsg || result.outResult || 'Wrapper save failed');
                    }

                    // Verify immediately by fetching from server and comparing the code body.
                    const verifyTableset = await client.getLibrary(libraryId);
                    const verifyFunc = verifyTableset.EfxFunction.find(f => f.FunctionID === functionId);

                    if (!verifyFunc) {
                        throw new Error(`Verification failed: ${libraryId}.${functionId} not found after save`);
                    }

                    const verifyCode = epicorClient_1.EpicorClient.extractCode(verifyFunc.Body).code;

                    if (normalizeCodeForCompare(verifyCode) !== normalizeCodeForCompare(fileContent)) {
                        throw new Error(
                            "EFx Push verification failed: wrapper returned success, but server Body does not match editor text."
                        );
                    }

                    efxDiagnostics.set(uri, []);
                    vscode.window.showInformationMessage(`EFx: Verified save of ${libraryId}.${functionId}`);

                    // Keep local cache accurate for the no-change validation guard.
                    const cachedTableset = pulledTablesets.get(libraryId);
                    const cachedFunc = cachedTableset?.EfxFunction?.find(f => f.FunctionID === functionId);
                    if (cachedFunc && result.newBody) {
                        cachedFunc.Body = result.newBody;
                    }

                    treeProvider.invalidateCache(libraryId);
                    // The pushed body is now stale in the find index.
                    clearSearchCache();
                    return outcome(true, `Verified save of ${libraryId}.${functionId}`);
                }
                catch (err) {
                    console.error("EFx Push failed:", err);
                    vscode.window.showErrorMessage(`EFx Push failed: ${err.message}`);
                    return outcome(false, err.message);
                }
            });
    }));
    // ── EFx: Regenerate / Validate Library ──
    context.subscriptions.push(vscode.commands.registerCommand("efx.regenerateLibrary", async (node) => {
        if (!client) {
            vscode.window.showWarningMessage("EFx: Configure connection first");
            return;
        }

        let libraryId;

        if (node?.library?.LibraryID) {
            libraryId = node.library.LibraryID;
        }
        else if (node?.libraryId) {
            libraryId = node.libraryId;
        }
        else {
            const editor = vscode.window.activeTextEditor;
            if (editor) {
                const mapping = fileMap.get(normalizeFsPath(editor.document.uri.fsPath));
                if (mapping && !mapping.isBpm) {
                    libraryId = mapping.libraryId;
                }
            }
        }

        if (!libraryId) {
            libraryId = await vscode.window.showInputBox({
                prompt: "Library ID to regenerate / validate",
                placeHolder: "e.g. PimberlyFuncts"
            });
        }

        if (!libraryId) return;

        await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: `Validating ${libraryId}...` },
            async () => {
                try {
                    const result = await client.regenerateLibrary(libraryId);
                    const errors = result.errors || [];

                    if (errors.length === 0) {
                        vscode.window.showInformationMessage(`EFx: ${libraryId} validated with no reported errors`);
                        return;
                    }

                    const msg = formatBOUpdErrors(errors);

                    const doc = await vscode.workspace.openTextDocument({
                        language: "markdown",
                        content: `# EFx Validation Errors: ${libraryId}\n\n\`\`\`text\n${msg}\n\`\`\`\n`
                    });

                    await vscode.window.showTextDocument(doc, vscode.ViewColumn.Two);

                    vscode.window.showWarningMessage(`EFx: ${libraryId} has ${errors.length} validation error(s)`);
                }
                catch (err) {
                    vscode.window.showErrorMessage(`EFx Validate failed: ${err.message}`);
                }
            }
        );
    }));
    // -- Execute Function --
    context.subscriptions.push(vscode.commands.registerCommand("efx.executeFunction", async (node) => {
        if (!client || !node) {
            return;
        }
        const profile = getActiveProfile();
        const companies = profile ? (profile.companies || []) : [];
        const defaultCompany = getActiveCompany() || (companies[0] || '');
        // Determine if this library is unpromoted (staging) so execute uses the right URL
        const libMeta = (treeProvider.libraries || []).find(l => l.LibraryID === node.libraryId);
        const staging = libMeta ? !libMeta.Published : false;
        await executeViewProvider.load(client, node.libraryId, node.func.FunctionID, node.signatures, companies, defaultCompany, treeProvider, staging);
    }));
    // -- Demote Library --
    context.subscriptions.push(vscode.commands.registerCommand("efx.demoteLibrary", async (node) => {
        if (!client || !node) {
            return;
        }
        const confirm = await vscode.window.showWarningMessage(`Demote ${node.library.LibraryID} from production?`, { modal: true }, "Demote");
        if (confirm !== "Demote") {
            return;
        }
        try {
            await client.demoteFromProduction(node.library.LibraryID);
            vscode.window.showInformationMessage(`EFx: Demoted ${node.library.LibraryID}`);
            await treeProvider.refresh();
        }
        catch (err) {
            vscode.window.showErrorMessage(`EFx Demote failed: ${err.message}`);
        }
    }));
    // -- Promote Library --
    context.subscriptions.push(vscode.commands.registerCommand("efx.promoteLibrary", async (node) => {
        if (!client || !node) {
            return;
        }
        const confirm = await vscode.window.showWarningMessage(`Promote ${node.library.LibraryID} to production?`, { modal: true }, "Promote");
        if (confirm !== "Promote") {
            return;
        }
        try {
            await client.promoteToProduction(node.library.LibraryID);
            vscode.window.showInformationMessage(`EFx: Promoted ${node.library.LibraryID}`);
            await treeProvider.refresh();
        }
        catch (err) {
            vscode.window.showErrorMessage(`EFx Promote failed: ${err.message}`);
        }
    }));
    // ── New Function ──
    context.subscriptions.push(vscode.commands.registerCommand("efx.newFunction", async (node) => {
        if (!client) {
            vscode.window.showWarningMessage('EFx: Configure connection first');
            return;
        }

        // Get library ID from tree node or prompt
        let libraryId;
        if (node && node.library) {
            libraryId = node.library.LibraryID;
        } else if (node && node.libraryId) {
            libraryId = node.libraryId;
        } else {
            libraryId = await vscode.window.showInputBox({
                prompt: 'Library ID to add the function to',
                placeHolder: 'e.g. PaintLineFuncts',
            });
        }
        if (!libraryId) return;

        const functionId = await vscode.window.showInputBox({
            prompt: 'New Function ID',
            placeHolder: 'e.g. MyNewFunction',
            validateInput: (val) => {
                if (!val || val.trim().length === 0) return 'Function ID is required';
                if (/\s/.test(val)) return 'Function ID cannot contain spaces';
                return null;
            }
        });
        if (!functionId) return;

        const description = await vscode.window.showInputBox({
            prompt: 'Description (optional)',
            placeHolder: 'Short description of the function',
        });

        // ── Collect request/response params before creating ──
        const PARAM_TYPES = [
            'string', 'int', 'decimal', 'bool', 'DateTime',
            'System.Data.DataSet', 'System.Data.DataTable', 'Custom…'
        ];

        async function collectParams(label) {
            const params = [];
            while (true) {
                const argName = await vscode.window.showInputBox({
                    prompt: `${label} param name (leave blank to finish)`,
                    placeHolder: 'e.g. partNum',
                    ignoreFocusOut: true,
                });
                if (!argName) break;
                const typePick = await vscode.window.showQuickPick(
                    PARAM_TYPES.map(t => ({ label: t })),
                    { placeHolder: `Data type for "${argName}"`, ignoreFocusOut: true }
                );
                if (!typePick) break;
                let dataType = typePick.label;
                if (dataType === 'Custom…') {
                    const custom = await vscode.window.showInputBox({
                        prompt: 'Enter full .NET type name',
                        placeHolder: 'e.g. Erp.Tablesets.SalesOrderTableset',
                        ignoreFocusOut: true,
                    });
                    if (!custom) break;
                    dataType = custom;
                }
                params.push({ ArgumentName: argName, DataType: dataType });
            }
            return params;
        }

        const addReqPick = await vscode.window.showQuickPick(
            [{ label: 'Skip — add later', value: false }, { label: 'Add request params now', value: true }],
            { placeHolder: 'Add request parameters?', ignoreFocusOut: true }
        );
        const requestParams = (addReqPick?.value) ? await collectParams('Request') : [];

        const addRespPick = await vscode.window.showQuickPick(
            [{ label: 'Skip — add later', value: false }, { label: 'Add response params now', value: true }],
            { placeHolder: 'Add response parameters?', ignoreFocusOut: true }
        );
        const responseParams = (addRespPick?.value) ? await collectParams('Response') : [];

        const allSigs = [
            ...requestParams.map((p, i) => ({ ...p, Response: false, Order: i })),
            ...responseParams.map((p, i) => ({ ...p, Response: true, Order: i })),
        ];

        await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: `Creating ${functionId}...` },
            async () => {
                try {
                    const created = await coreCreateFunction(libraryId, functionId, description, allSigs);
                    if (created.diagnostics.length > 0) {
                        vscode.window.showWarningMessage(`EFx: ${functionId} created with diagnostics:\n${created.diagnostics.join('\n')}`);
                    } else {
                        vscode.window.showInformationMessage(`EFx: Created ${libraryId}.${functionId} ✓`);
                    }
                    if (allSigs.length > 0) {
                        if (created.signaturesSaved) {
                            vscode.window.showInformationMessage(`EFx: Saved ${allSigs.length} parameter(s) for ${functionId} ✓`);
                        } else {
                            vscode.window.showWarningMessage(`EFx: Function created but signatures failed: ${created.signatureError}. Add them via ⚙ Edit Signatures in the Execute panel.`);
                        }
                    }
                } catch (err) {
                    vscode.window.showErrorMessage(`EFx: Create function failed: ${err.message}`);
                }
            }
        );
    }));

    // ── Delete Function ──
    context.subscriptions.push(vscode.commands.registerCommand("efx.deleteFunction", async (node) => {
        if (!client) {
            vscode.window.showWarningMessage('EFx: Configure connection first');
            return;
        }
        if (!node) {
            vscode.window.showWarningMessage('EFx: Delete must be invoked from a function in the tree.');
            return;
        }
        const libraryId = node.libraryId;
        const functionId = node.func && node.func.FunctionID;
        if (!libraryId || !functionId) {
            vscode.window.showErrorMessage('EFx: Could not determine library/function from selection.');
            return;
        }

        const confirm = await vscode.window.showWarningMessage(
            `Delete function "${functionId}" from library "${libraryId}"? This cannot be undone.`,
            { modal: true },
            "Delete"
        );
        if (confirm !== "Delete") return;

        await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: `Deleting ${functionId}...` },
            async () => {
                try {
                    await coreDeleteFunction(libraryId, functionId);
                    // Trash the local copy too, so it can't be pushed back by accident.
                    let note = "";
                    const root = profileRootNoPrompt(getActiveProfileName());
                    const local = root && path.join(root, "Libraries", libraryId, `${functionId}.cs`);
                    if (local && fs.existsSync(local)) {
                        const open = vscode.workspace.textDocuments.find(d => normalizeFsPath(d.uri.fsPath) === normalizeFsPath(local));
                        if (open && open.isDirty) note = " (local file kept, it has unsaved changes)";
                        else {
                            try {
                                await vscode.workspace.fs.delete(vscode.Uri.file(local), { useTrash: true });
                                note = " (local file moved to Trash)";
                            } catch (e) {
                                note = ` (local file is still there: ${e.message})`;
                            }
                        }
                    }
                    vscode.window.showInformationMessage(`EFx: Deleted ${libraryId}.${functionId} ✓${note}`);
                } catch (err) {
                    vscode.window.showErrorMessage(`EFx: Delete function failed: ${err.message}`);
                }
            }
        );
    }));
    // ── New Library ──
    context.subscriptions.push(vscode.commands.registerCommand("efx.newLibrary", async () => {
        if (!client) {
            vscode.window.showWarningMessage('EFx: Configure connection first');
            return;
        }

        const libraryId = await vscode.window.showInputBox({
            prompt: 'New Library ID',
            placeHolder: 'e.g. MyNewLibrary',
            validateInput: (val) => {
                if (!val || val.trim().length === 0) return 'Library ID is required';
                if (/\s/.test(val)) return 'Library ID cannot contain spaces';
                return null;
            }
        });
        if (!libraryId) return;

        const description = await vscode.window.showInputBox({
            prompt: 'Description (optional)',
            placeHolder: 'Short description of the library',
        });

        await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: `Creating library ${libraryId}...` },
            async () => {
                try {
                    const diagnostics = await coreCreateLibrary(libraryId, description);
                    if (diagnostics.length > 0) {
                        vscode.window.showWarningMessage(`EFx: Library ${libraryId} created with diagnostics:\n${diagnostics.join('\n')}`);
                    } else {
                        vscode.window.showInformationMessage(`EFx: Created library ${libraryId} ✓`);
                    }
                } catch (err) {
                    vscode.window.showErrorMessage(`EFx: Create library failed: ${err.message}`);
                }
            }
        );
    }));

    // ── Add Table Reference ──
    context.subscriptions.push(vscode.commands.registerCommand("efx.addTable", async (node) => {
        if (!client || !node) return;
        const libraryId = node.libraryId;

        const COMMON_TABLES = [
            'ERP.Part', 'ERP.PartBin', 'ERP.PartCost', 'ERP.PartPlant', 'ERP.PartUOM', 'ERP.PartWhse',
            'ERP.PartCOO', 'ERP.PartPC', 'ERP.PartRev',
            'ERP.Customer', 'ERP.CustCnt', 'ERP.ShipTo',
            'ERP.OrderHed', 'ERP.OrderDtl', 'ERP.OrderRel',
            'ERP.QuoteHed', 'ERP.QuoteDtl',
            'ERP.JobHead', 'ERP.JobAsmbl', 'ERP.JobMtl', 'ERP.JobOper',
            'ERP.ShipHead', 'ERP.ShipDtl',
            'ERP.PurchaseOrder', 'ERP.PODetail', 'ERP.PORel',
            'ERP.Vendor', 'ERP.VendPart',
            'ERP.PriceLst', 'ERP.PriceLstParts',
            'ERP.LaborDtl', 'ERP.LaborHed',
            'ERP.PlantWhse', 'ERP.PartTran',
            'ERP.Country', 'ERP.Currency',
            'ERP.UD01', 'ERP.UD02', 'ERP.UD03', 'ERP.UD04', 'ERP.UD05',
            'ERP.UD06', 'ERP.UD07', 'ERP.UD08', 'ERP.UD09', 'ERP.UD10',
            'ICE.UD11', 'ICE.UD12', 'ICE.UD13', 'ICE.UD14', 'ICE.UD15',
            'ICE.UD16', 'ICE.UD17', 'ICE.UD18', 'ICE.UD19', 'ICE.UD20',
        ].sort();

        const picks = [
            { label: '$(edit) Enter manually...', alwaysShow: true, manual: true },
            ...COMMON_TABLES.map(t => ({ label: t, manual: false }))
        ];

        const selection = await vscode.window.showQuickPick(picks, {
            placeHolder: 'Select a table or enter manually (format: ERP.Part)',
            matchOnDescription: true,
        });
        if (!selection) return;

        let tableId;
        if (selection.manual) {
            tableId = await vscode.window.showInputBox({
                prompt: 'Table ID',
                placeHolder: 'e.g. ERP.PartBin or ICE.UD11',
                validateInput: v => (!v || !v.includes('.')) ? 'Format must be NAMESPACE.TableName' : null
            });
        } else {
            tableId = selection.label;
        }
        if (!tableId) return;

        const updatablePick = await vscode.window.showQuickPick(
            [{ label: 'Read-only', value: false }, { label: 'Updatable', value: true }],
            { placeHolder: 'Read-only or Updatable?' }
        );
        if (!updatablePick) return;

        await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: `Adding table ${tableId}...` },
            async () => {
                try {
                    const diagnostics = await coreAddReference(libraryId, 'table', tableId, { updatable: updatablePick.value });
                    if (diagnostics.length > 0) {
                        vscode.window.showWarningMessage(`EFx: Table added with diagnostics: ${diagnostics.join(', ')}`);
                    } else {
                        vscode.window.showInformationMessage(`EFx: Added table ${tableId} to ${libraryId} ✓`);
                    }
                } catch (err) {
                    vscode.window.showErrorMessage(`EFx: Add table failed: ${err.message}`);
                }
            }
        );
    }));

    // ── Set Table Read-only / Updatable ──
    context.subscriptions.push(vscode.commands.registerCommand("efx.setTableUpdatable", async (node) => {
        if (!client) { vscode.window.showWarningMessage("EFx: Configure connection first"); return; }
        if (!node || !node.row) { vscode.window.showWarningMessage("EFx: Must be invoked from a table in the tree."); return; }
        const libraryId = node.row.LibraryID;
        const tableId   = node.row.TableID;
        const current   = node.row.Updatable;
        if (!libraryId || !tableId) { vscode.window.showErrorMessage("EFx: Could not determine library/table from selection."); return; }
        const pick = await vscode.window.showQuickPick(
            [
                { label: "$(lock) Read-only",  value: false, description: current === false ? "current" : "" },
                { label: "$(edit) Updatable",  value: true,  description: current === true  ? "current" : "" },
            ],
            { placeHolder: `${tableId} — choose access mode` }
        );
        if (!pick || pick.value === current) return;
        await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: `Updating ${tableId}...` },
            async () => {
                try {
                    await coreSetTableUpdatable(libraryId, tableId, pick.value);
                    vscode.window.showInformationMessage(`EFx: ${tableId} set to ${pick.value ? "Updatable" : "Read-only"} ✓`);
                } catch (err) {
                    vscode.window.showErrorMessage(`EFx: Set updatable failed: ${err.message}`);
                }
            }
        );
    }));

    // ── Add Service Reference ──
    context.subscriptions.push(vscode.commands.registerCommand("efx.addService", async (node) => {
        if (!client || !node) return;
        const libraryId = node.libraryId;

        const COMMON_SERVICES = [
            'ERP:BO:Part', 'ERP:BO:PartBin', 'ERP:BO:PartWhse', 'ERP:BO:PartCost', 'ERP:BO:PartTran',
            'ERP:BO:Customer', 'ERP:BO:ShipTo',
            'ERP:BO:SalesOrder', 'ERP:BO:QuoteMgr',
            'ERP:BO:JobEntry', 'ERP:BO:JobStatus',
            'ERP:BO:CustShip', 'ERP:BO:SubShipD',
            'ERP:BO:PurchaseOrder', 'ERP:BO:Receipt',
            'ERP:BO:Vendor',
            'ERP:BO:LaborDtl',
            'ERP:BO:PriceLst',
            'ERP:BO:Currency', 'ERP:BO:Country',
            'ERP:BO:Inventory',
            'ICE:BO:UD11', 'ICE:BO:UD12', 'ICE:BO:UD13', 'ICE:BO:UD14', 'ICE:BO:UD15',
            'ICE:BO:UD16', 'ICE:BO:UD17', 'ICE:BO:UD18', 'ICE:BO:UD19', 'ICE:BO:UD20',
            'ICE:LIB:EfxLibraryDesigner',
        ].sort();

        const picks = [
            { label: '$(edit) Enter manually...', alwaysShow: true, manual: true },
            ...COMMON_SERVICES.map(s => ({ label: s, manual: false }))
        ];

        const selection = await vscode.window.showQuickPick(picks, {
            placeHolder: 'Select a service or enter manually (format: ERP:BO:Part)',
        });
        if (!selection) return;

        let serviceId;
        if (selection.manual) {
            serviceId = await vscode.window.showInputBox({
                prompt: 'Service ID',
                placeHolder: 'e.g. ERP:BO:Part or ICE:BO:UD11',
                validateInput: v => (!v || v.split(':').length < 3) ? 'Format must be NAMESPACE:TYPE:Name' : null
            });
        } else {
            serviceId = selection.label;
        }
        if (!serviceId) return;

        await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: `Adding service ${serviceId}...` },
            async () => {
                try {
                    const diagnostics = await coreAddReference(libraryId, 'service', serviceId, {});
                    if (diagnostics.length > 0) {
                        vscode.window.showWarningMessage(`EFx: Service added with diagnostics: ${diagnostics.join(', ')}`);
                    } else {
                        vscode.window.showInformationMessage(`EFx: Added service ${serviceId} to ${libraryId} ✓`);
                    }
                } catch (err) {
                    vscode.window.showErrorMessage(`EFx: Add service failed: ${err.message}`);
                }
            }
        );
    }));

    // ── Add Assembly Reference ──
    context.subscriptions.push(vscode.commands.registerCommand("efx.addAssembly", async (node) => {
        if (!client || !node) return;
        const libraryId = node.libraryId;

        const COMMON_ASSEMBLIES = [
            'Newtonsoft.Json.dll',
            'Ice.Contracts.BO.DynamicQuery.dll',
            'Ice.Contracts.BO.BAQDesigner.dll',
            'Erp.Contracts.BO.Part.dll',
            'Erp.Contracts.BO.JobEntry.dll',
            'Erp.Contracts.BO.SalesOrder.dll',
            'Erp.Contracts.BO.QuoteMgr.dll',
            'Erp.Contracts.BO.CustShip.dll',
            'Erp.Contracts.BO.PurchaseOrder.dll',
            'Erp.Contracts.BO.LaborDtl.dll',
            'Erp.Contracts.BO.Inventory.dll',
            'Erp.Contracts.BO.Customer.dll',
            'Erp.Contracts.BO.Vendor.dll',
            'Ice.Contracts.BO.UD11.dll',
            'Ice.Contracts.BO.UD15.dll',
            'System.Net.Http.dll',
            'System.Xml.dll',
            'System.Linq.dll',
        ].sort();

        const picks = [
            { label: '$(edit) Enter manually...', alwaysShow: true, manual: true },
            ...COMMON_ASSEMBLIES.map(a => ({ label: a, manual: false }))
        ];

        const selection = await vscode.window.showQuickPick(picks, {
            placeHolder: 'Select an assembly or enter manually (include .dll)',
        });
        if (!selection) return;

        let assembly;
        if (selection.manual) {
            assembly = await vscode.window.showInputBox({
                prompt: 'Assembly filename',
                placeHolder: 'e.g. Newtonsoft.Json.dll',
                validateInput: v => (!v || !v.toLowerCase().endsWith('.dll')) ? 'Must end in .dll' : null
            });
        } else {
            assembly = selection.label;
        }
        if (!assembly) return;

        await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: `Adding assembly ${assembly}...` },
            async () => {
                try {
                    const diagnostics = await coreAddReference(libraryId, 'assembly', assembly, {});
                    if (diagnostics.length > 0) {
                        vscode.window.showWarningMessage(`EFx: Assembly added with diagnostics: ${diagnostics.join(', ')}`);
                    } else {
                        vscode.window.showInformationMessage(`EFx: Added assembly ${assembly} to ${libraryId} ✓`);
                    }
                } catch (err) {
                    vscode.window.showErrorMessage(`EFx: Add assembly failed: ${err.message}`);
                }
            }
        );
    }));

    // ── Add Library Reference ──
    context.subscriptions.push(vscode.commands.registerCommand("efx.addLibraryRef", async (node) => {
        if (!client || !node) return;
        const libraryId = node.libraryId;

        // Use live library list from tree for suggestions
        const allLibraries = treeProvider.libraries || [];
        const otherLibraries = allLibraries
            .map(l => l.LibraryID)
            .filter(id => id !== libraryId)
            .sort();

        const picks = [
            { label: '$(edit) Enter manually...', alwaysShow: true, manual: true },
            ...otherLibraries.map(id => ({ label: id, manual: false }))
        ];

        const selection = await vscode.window.showQuickPick(picks, {
            placeHolder: otherLibraries.length > 0
                ? 'Select a library to reference'
                : 'Enter library ID (refresh tree first to get suggestions)',
        });
        if (!selection) return;

        let libraryRef;
        if (selection.manual) {
            libraryRef = await vscode.window.showInputBox({
                prompt: 'Library ID to reference',
                placeHolder: 'e.g. LogFuncts',
                validateInput: v => (!v || v.trim().length === 0) ? 'Library ID is required' : null
            });
        } else {
            libraryRef = selection.label;
        }
        if (!libraryRef) return;

        const modePick = await vscode.window.showQuickPick(
            [
                { label: 'Normal (0)', value: 0, description: 'Standard reference' },
                { label: 'Read-only (1)', value: 1, description: 'Cannot call mutating functions' },
                { label: 'Hidden (2)', value: 2, description: 'Not visible in designer' },
            ],
            { placeHolder: 'Reference mode' }
        );
        if (!modePick) return;

        await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: `Adding library ref ${libraryRef}...` },
            async () => {
                try {
                    const diagnostics = await coreAddReference(libraryId, 'library', libraryRef, { mode: modePick.value });
                    if (diagnostics.length > 0) {
                        vscode.window.showWarningMessage(`EFx: Library ref added with diagnostics: ${diagnostics.join(', ')}`);
                    } else {
                        vscode.window.showInformationMessage(`EFx: Added library ref ${libraryRef} to ${libraryId} ✓`);
                    }
                } catch (err) {
                    vscode.window.showErrorMessage(`EFx: Add library ref failed: ${err.message}`);
                }
            }
        );
    }));
    // ── BPM diagnostics collection ──
    const bpmDiagnostics = vscode.languages.createDiagnosticCollection('epicor-bpm');
    context.subscriptions.push(bpmDiagnostics);

    // ── EFx diagnostics collection ──
    const efxDiagnostics = vscode.languages.createDiagnosticCollection('epicor-efx');
    context.subscriptions.push(efxDiagnostics);

    // ── BPM validation state machine ──
    // Same idle/running/dirty pattern as EFx — at most one validation session per file.
    const bpmValidationState = new Map();

    function getBpmState(filePath) {
        if (!bpmValidationState.has(filePath)) {
            bpmValidationState.set(filePath, { status: 'idle', timer: null });
        }
        return bpmValidationState.get(filePath);
    }

    function scheduleBpmValidation(filePath, mapping) {
        const state = getBpmState(filePath);
        if (state.status === 'running' || state.status === 'dirty') {
            if (state.timer) { clearTimeout(state.timer); state.timer = null; }
            state.status = 'dirty';
            return;
        }
        if (state.timer) clearTimeout(state.timer);
        state.timer = setTimeout(() => {
            state.timer = null;
            state.status = 'running';
            runBpmValidation(filePath, mapping);
        }, 500);
    }

    async function runBpmValidation(filePath, mapping) {
        const state = bpmValidationState.get(filePath);
        if (!state) return;
        try {
            if (!bpmClientInst || !mapping.isBpm || !mapping.functionDefinition) return;
            const openDoc = vscode.workspace.textDocuments.find(
                d => normalizeFsPath(d.uri.fsPath) === normalizeFsPath(filePath)
            );
            const strippedBpm = stripGeneratedHeaderInfo(openDoc ? openDoc.getText() : fs.readFileSync(filePath, 'utf-8'));
            const code = strippedBpm.content;
            const headerOffset = strippedBpm.lineOffset;
            const diagnostics = await bpmClientInst.validateCustomCode(code, mapping.functionDefinition);
            const uri = vscode.Uri.file(filePath);
            if (!diagnostics || diagnostics.length === 0) {
                bpmDiagnostics.set(uri, []);
            } else {
                const vsDiags = diagnostics.map(d => {
                    // Spans are relative to the stripped code — shift down by
                    // the removed header lines so squiggles land on the right line.
                    const rawStart = Math.max(0, (d.Span?.start?.line ?? 1) - 1);
                    const rawEnd = Math.max(rawStart, (d.Span?.end?.line ?? rawStart + 1) - 1);
                    const startLine = rawStart + headerOffset;
                    const endLine = rawEnd + headerOffset;
                    const startCol = Math.max(0, d.Span?.start?.column ?? 0);
                    const endCol = Math.max(0, d.Span?.end?.column ?? startCol + 1);
                    const range = new vscode.Range(startLine, startCol, endLine, endCol);
                    const severity = severityFromCode(d.Severity);
                    const msg = `${d.Code}: ${d.Message}`;
                    return new vscode.Diagnostic(range, msg, severity);
                });
                bpmDiagnostics.set(uri, vsDiags);
            }
        } catch (_) {
            // Non-fatal
        } finally {
            const currentState = bpmValidationState.get(filePath);
            if (!currentState) return;
            const wasDirty = currentState.status === 'dirty';
            currentState.status = 'idle';
            if (wasDirty) {
                currentState.status = 'running';
                runBpmValidation(filePath, mapping);
            }
        }
    }

    // Recover fileMap entries for files reopened from a previous session —
    // fileMap is in-memory only, so a fresh VS Code process starts with
    // nothing pulled until this rehydrates from the file's own metadata.
    context.subscriptions.push(vscode.workspace.onDidOpenTextDocument(async doc => {
        const filePath = doc.uri.fsPath;
        if (!filePath.endsWith('.cs') || fileMap.has(normalizeFsPath(filePath))) return;
        const configuredBase = vscode.workspace.getConfiguration('efx').get('storageLocation');
        if (!configuredBase || !filePath.startsWith(String(configuredBase))) return;
        await resolveMapping(filePath);
    }));
    // Watch open documents for BPM file changes
    context.subscriptions.push(vscode.workspace.onDidChangeTextDocument(e => {
        const filePath = e.document.uri.fsPath;
        const mapping = fileMap.get(normalizeFsPath(filePath));
        if (mapping && mapping.isBpm && mapping.functionDefinition) {
            scheduleBpmValidation(filePath, mapping);
        }
        if (mapping && !mapping.isBpm && !mapping.widgetNodeId && !mapping.isWidgetCode && client) {
            // EFx: scheduleEfxValidation manages its own state machine — no text passed here.
            // It always reads fresh document text at fire time so DIRTY re-runs get current code.
            scheduleEfxValidation(filePath, mapping);
        }
    }));

    // ── Auto-push on save (if enabled in profile) ──
    context.subscriptions.push(vscode.workspace.onDidSaveTextDocument(async (doc) => {
        const normalized = normalizeFsPath(doc.uri.fsPath);
        // Skip if the save was triggered by our own push handler (prevents double-push).
        if (pushInProgress.has(normalized)) return;
        const mapping = await resolveMapping(doc.uri.fsPath);
        // A widget scratch file exists only to edit one widget — saving is the
        // push, no separate command and no autoPush opt-in.
        if (mapping?.isWidgetCode) {
            await pushWidgetCodeFile(doc.uri.fsPath, mapping);
            return;
        }
        if (!mapping || mapping.isBpm || !client) return;
        const activeProfile = getActiveProfile();
        if (!activeProfile?.autoPush) return;
        // Fire push silently — skipConfirm=true so no modal dialog
        await vscode.commands.executeCommand('efx.pushFunction', null, true);
    }));

    // Clear diagnostics and validation state when a file is closed
    context.subscriptions.push(vscode.workspace.onDidCloseTextDocument(doc => {
        const filePath = doc.uri.fsPath;
        const mapping = fileMap.get(normalizeFsPath(filePath));
        if (mapping && mapping.isBpm) {
            bpmDiagnostics.delete(doc.uri);
            const bpmState = bpmValidationState.get(filePath);
            if (bpmState?.timer) clearTimeout(bpmState.timer);
            bpmValidationState.delete(filePath);
        }
        if (mapping && !mapping.isBpm) {
            efxDiagnostics.delete(doc.uri);
            const state = efxValidationState.get(filePath);
            if (state?.timer) clearTimeout(state.timer);
            efxValidationState.delete(filePath);
        }
        // Auto-clean: remove the local copy once its tab is closed, but only
        // when there's nothing unsaved — never delete on a dirty/discarded close.
        if (mapping && !doc.isDirty) {
            const activeProfile = getActiveProfile();
            if (activeProfile?.autoClean) {
                try {
                    fs.unlinkSync(filePath);
                    fileMap.delete(normalizeFsPath(filePath));
                }
                catch {
                    // best-effort cleanup
                }
            }
        }
    }));

    // ── EFx validation state machine ──
    // Per-file states:
    //   'idle'    — no validation running, debounce timer may be pending
    //   'running' — validation in-flight, no new edits since it started
    //   'dirty'   — validation in-flight AND new edits arrived during the run
    //
    // At most ONE session is ever open per file. Edits that arrive while a session is
    // open collapse into a single 'dirty' flag and trigger exactly one re-run on completion.
    const efxValidationState = new Map();
    // filePath → { status: 'idle'|'running'|'dirty', timer: TimeoutHandle|null }

    function getEfxState(filePath) {
        if (!efxValidationState.has(filePath)) {
            efxValidationState.set(filePath, { status: 'idle', timer: null });
        }
        return efxValidationState.get(filePath);
    }

    function scheduleEfxValidation(filePath, mapping) {
        const state = getEfxState(filePath);

        if (state.status === 'running' || state.status === 'dirty') {
            // Validation already in-flight — collapse all edits into a dirty flag.
            if (state.timer) { clearTimeout(state.timer); state.timer = null; }
            state.status = 'dirty';
            return;
        }

        // idle — reset the debounce timer
        if (state.timer) clearTimeout(state.timer);
        state.timer = setTimeout(() => {
            state.timer = null;
            state.status = 'running';
            runEfxValidation(filePath, mapping);
        }, 1500);
    }

    async function runEfxValidation(filePath, mapping) {
        const state = efxValidationState.get(filePath);
        if (!state) return; // file was closed while queued

        try {
            if (!client || !mapping.libraryId || !mapping.functionId) return;
            // The Code/Usings wrapper save can't express a widget flow, so
            // validating a widget-backed file would overwrite it. Push handles
            // validation for those.
            if (mapping.widgetNodeId || mapping.isWidgetCode) return;

            // Always read current document text — critical for DIRTY re-runs
            const openDoc = vscode.workspace.textDocuments.find(
                d => normalizeFsPath(d.uri.fsPath) === normalizeFsPath(filePath)
            );
            const strippedEfx = stripGeneratedHeaderInfo(openDoc ? openDoc.getText() : fs.readFileSync(filePath, 'utf-8'));
            const code = strippedEfx.content;
            const headerOffset = strippedEfx.lineOffset;

                // ── No-change guard: skip network call if code matches cache ──
                const cachedTableset = pulledTablesets.get(mapping.libraryId);
                const cachedFunc = cachedTableset?.EfxFunction?.find(f => f.FunctionID === mapping.functionId);
                if (cachedFunc) {
                    const cachedCode = epicorClient_1.EpicorClient.extractCode(cachedFunc.Body).code;
                    if (normalizeCodeForCompare(cachedCode) === normalizeCodeForCompare(code)) {
                        // Code unchanged — clear any stale squiggles and bail
                        efxDiagnostics.set(vscode.Uri.file(filePath), []);
                        return;
                    }
                }

                const usings = cachedFunc
                    ? epicorClient_1.EpicorClient.extractCode(cachedFunc.Body).usings
                    : '';

                const { diagnostics, saved, newBody } = await client.validateFunctionViaWrapper(
                    mapping.libraryId,
                    mapping.functionId,
                    code,
                    usings,
                    'Utilities',
                    'ApplyChangesWithDiagnostics',
                    cachedTableset // avoid re-downloading the full library every debounce
                );

                // ── Cache sync: if Epicor accepted the save, update local cache ──
                // Keeps the no-change guard accurate on the next debounce fire.
                if (saved && cachedTableset && cachedFunc) {
                    cachedFunc.Body = newBody;
                }
                if (saved) recordBase(filePath, code);

                const uri = vscode.Uri.file(filePath);

                if (!diagnostics || diagnostics.length === 0) {
                    efxDiagnostics.set(uri, []);
                } else {
                const vsDiags = diagnostics.map(d => {
                    // Structured object — what ApplyChangesWithDiagnostics actually returns.
                    // All positions are relative to the STRIPPED code; shift down by
                    // the removed header lines so squiggles land on the right line.
                    if (typeof d === 'object' && d !== null) {
                        const parsedLine = Number.isInteger(d.Line) ? d.Line : undefined;
                        const parsedCol = Number.isInteger(d.Column) ? d.Column - 1 : undefined;
                        const rawStart = Math.max(0, (d.Span?.start?.line ?? parsedLine ?? 1) - 1);
                        const rawEnd = Math.max(rawStart, (d.Span?.end?.line ?? parsedLine ?? rawStart + 1) - 1);
                        const startLine = rawStart + headerOffset;
                        const endLine = rawEnd + headerOffset;
                        const startCol = Math.max(0, d.Span?.start?.column ?? parsedCol ?? 0);
                        const endCol = Math.max(0, d.Span?.end?.column ?? startCol + 1);
                        const severity = severityFromCode(d.Severity);
                        const msg = [d.Code, d.Message].filter(Boolean).join(': ');
                        return new vscode.Diagnostic(
                            new vscode.Range(startLine, startCol, endLine, endCol),
                            msg || String(d),
                            severity
                        );
                    }
                    // Fallback: plain string "(line,col): error CSxxxx: msg"
                    const m = String(d).match(/\((\d+),(\d+)\).*?(error|warning|info)\s+(CS\w+)?:?\s*(.*)/i);
                    if (m) {
                        const line = Math.max(0, parseInt(m[1]) - 1) + headerOffset;
                        const col = Math.max(0, parseInt(m[2]) - 1);
                        const sev = m[3].toLowerCase();
                        return new vscode.Diagnostic(
                            new vscode.Range(line, col, line, col + 1),
                            `${m[4] ? m[4] + ': ' : ''}${m[5]}`,
                            sev === 'warning' ? vscode.DiagnosticSeverity.Warning
                                : sev === 'info' ? vscode.DiagnosticSeverity.Information
                                    : vscode.DiagnosticSeverity.Error
                        );
                    }
                    return new vscode.Diagnostic(
                        new vscode.Range(0, 0, 0, 1),
                        String(d),
                        vscode.DiagnosticSeverity.Error
                    );
                });

                efxDiagnostics.set(uri, vsDiags);
            }

        } catch (_) {
            // Non-fatal — swallow network/parse errors silently
        } finally {
            // ── State machine transition ──
            const currentState = efxValidationState.get(filePath);
            if (!currentState) return; // file was closed mid-run
            const wasDirty = currentState.status === 'dirty';
            currentState.status = 'idle';
            if (wasDirty) {
                // Edits arrived while we were running — re-run exactly once with current code
                currentState.status = 'running';
                runEfxValidation(filePath, mapping);
            }
        }
    }
    context.subscriptions.push(vscode.commands.registerCommand("efx.bpm.refresh", async () => {
        if (!bpmClientInst) {
            vscode.window.showWarningMessage('BPM: Configure connection first');
            return;
        }
        await bpmTreeProvider.refresh();
    }));

    // ── BPM: Open Widget Panel ──
    context.subscriptions.push(vscode.commands.registerCommand("efx.bpm.openWidgetPanel", async (nodeOrArg) => {
        if (!bpmClientInst) {
            vscode.window.showWarningMessage('BPM: Configure connection first');
            return;
        }
        let directive;
        if (nodeOrArg?.directive) directive = nodeOrArg.directive;
        else if (nodeOrArg instanceof bpmTreeProvider_1.BpmDirectiveNode) directive = nodeOrArg.directive;
        if (!directive) { vscode.window.showWarningMessage('BPM: Select a directive'); return; }
        openBpmWidgetPanel(context, bpmClientInst, directive);
    }));

    // ── EFx: Open Function Widget Graph ──
    context.subscriptions.push(vscode.commands.registerCommand("efx.openFunctionWidgets", async (nodeOrArg) => {
        if (!client) {
            vscode.window.showWarningMessage("EFx: Configure connection first");
            return;
        }
        const libraryId = nodeOrArg?.libraryId;
        const functionId = nodeOrArg?.func?.FunctionID || nodeOrArg?.functionId;
        if (!libraryId || !functionId) {
            vscode.window.showWarningMessage("EFx: Select a function");
            return;
        }
        try {
            await openEfxWidgetPanel(context, client, libraryId, functionId, nodeOrArg?.func?.Body);
        } catch (err) {
            vscode.window.showErrorMessage(`EFx: Could not open widget graph — ${err.message}`);
        }
    }));

    // ── Widget: Open one custom-code widget in a real editor ──
    // Raised by a double-click in the widget graph. The file is a scratch copy
    // of that widget's C#; saving it pushes straight back into the widget.
    context.subscriptions.push(vscode.commands.registerCommand("efx.widget.openCode", async (arg) => {
        const meta = arg?.meta;
        if (!meta || !arg.nodeId) return;

        const profileRoot = await getProfileStorageRoot();
        if (!profileRoot) {
            vscode.window.showWarningMessage("EFx: Storage location not set — cannot open widget code.");
            return;
        }
        const { filePath, functionDefinition } = await writeWidgetFile(arg, profileRoot, true);
        const doc = await vscode.workspace.openTextDocument(filePath);
        await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
        vscode.window.showInformationMessage(`Widget "${arg.label}" opened — save to push it back to Epicor.`);

        if (functionDefinition) {
            scheduleBpmValidation(filePath, fileMap.get(normalizeFsPath(filePath)));
        }
    }));

    // One widget's C# as a scratch file. Shared by the command above and the
    // Claude bridge. Without overwrite, a file holding different code is kept.
    async function writeWidgetFile(arg, profileRoot, overwrite) {
        const meta = arg.meta;
        const safe = v => String(v || "").replace(/[^a-zA-Z0-9_\-. ]/g, "_");
        const isBpm = meta.kind === "bpm";
        const ownerDir = isBpm
            ? path.join(profileRoot, "Widgets", "BPM", safe(meta.bpMethodCode), safe(meta.name))
            : path.join(profileRoot, "Widgets", safe(meta.libraryId), safe(meta.functionId));
        fs.mkdirSync(ownerDir, { recursive: true });
        const filePath = path.join(ownerDir, `${safe(arg.nodeId)}.cs`);

        // BPM widget code gets the same live syntax checking pulled directives get.
        let functionDefinition = null;
        if (isBpm && bpmClientInst && meta.source !== "DQ") {
            try {
                const source = meta.source || "BO";
                functionDefinition = bpmClient_1.definitionFor(source, await bpmClientInst.getBpmMethod(source, meta.bpMethodCode), meta.directiveId);
            } catch {
                // Validation is a bonus — never block opening the code on it.
            }
        }

        const header = (isBpm
            ? [
                `// BPM Directive: ${meta.name}`,
                `// Source: ${meta.source || "BO"}`,
                `// Method: ${meta.bpMethodCode}`,
                `// Type: ${typeLabelOf(meta.directiveType, meta.source || "BO")}`,
                `// DirectiveID: ${meta.directiveId}`,
            ]
            : [
                `// EFx Function: ${meta.libraryId}.${meta.functionId}`,
            ]).concat([
                `// Widget Code: ${arg.nodeId} (${arg.label})`,
                `// Pulled: ${new Date().toISOString()}`,
                "// Saving this file pushes the code back into this widget.",
                "// --------------------------------------------------",
                "",
            ]);

        // Re-opening a widget must not throw away edits that haven't been saved
        // (and therefore pushed) yet.
        const openDirty = vscode.workspace.textDocuments.find(
            d => normalizeFsPath(d.uri.fsPath) === normalizeFsPath(filePath) && d.isDirty);
        let kept = !!openDirty;
        if (!kept && !overwrite && fs.existsSync(filePath)) {
            const local = stripGeneratedHeader(fs.readFileSync(filePath, "utf-8"));
            kept = efxBody_1.normalizeCode(local) !== efxBody_1.normalizeCode(arg.code);
        }
        if (!kept) {
            fs.writeFileSync(filePath, header.join("\n") + "\n" + (arg.code || ""), "utf-8");
            recordBase(filePath, arg.code || "");
        }

        fileMap.set(normalizeFsPath(filePath), {
            isWidgetCode: true,
            nodeId: arg.nodeId,
            widgetMeta: meta,
            isBpm,
            libraryId: isBpm ? "__BPM__" : meta.libraryId,
            functionId: isBpm ? meta.directiveId : meta.functionId,
            bpmMethodCode: meta.bpMethodCode,
            source: meta.source || "BO",
            directiveId: meta.directiveId,
            directiveType: meta.directiveType,
            functionDefinition,
        });
        return { filePath, functionDefinition, kept };
    }

    // Writes a pulled directive's code file + fileMap entry. Shared by the pull
    // command and the Claude bridge. Returns { filePath, typeLabel, functionDefinition }.
    async function writeDirectiveFile(directive, code, profileRoot) {
        const source = bpmClient_1.bpmSourceOf(directive);
        const typeLabel = bpmClient_1.directiveTypeLabel(source, directive.DirectiveType);
        const bpmDir = path.join(profileRoot, 'BPM', bpmMethodDirName(directive.BpMethodCode));
        fs.mkdirSync(bpmDir, { recursive: true });

        const safeName = directive.Name.replace(/[^a-zA-Z0-9_\-. ]/g, '_');
        const filePath = path.join(bpmDir, `${typeLabel}_${safeName}.cs`);

        const header = [
            `// BPM Directive: ${directive.Name}`,
            `// Source: ${source}`,
            `// Method: ${directive.BpMethodCode}`,
            `// Type: ${typeLabel}`,
            `// Enabled: ${directive.IsEnabled}`,
            `// Group: ${directive.DirectiveGroup || '(none)'}`,
            `// DirectiveID: ${directive.DirectiveID}`,
            `// Pulled: ${new Date().toISOString()}`,
            `// --------------------------------------------------`,
            ``,
        ].join('\n');

        fs.writeFileSync(filePath, header + code, 'utf-8');
        recordBase(filePath, code);

        // Store mapping for push + validation. UBAQ directives can't be checked.
        const functionDefinition = source === 'DQ' ? null
            : bpmClient_1.definitionFor(source, await bpmClientInst.getBpmMethod(source, directive.BpMethodCode), directive.DirectiveID);

        fileMap.set(normalizeFsPath(filePath), {
            libraryId: '__BPM__',
            functionId: directive.DirectiveID,
            bpmMethodCode: directive.BpMethodCode,
            source,
            directiveId: directive.DirectiveID,
            directiveType: directive.DirectiveType,
            isBpm: true,
            functionDefinition,
        });

        return { filePath, typeLabel, functionDefinition };
    }
    // ── BPM: Pull Directive Code ──
    context.subscriptions.push(vscode.commands.registerCommand("efx.bpm.pullDirective", async (nodeOrArg) => {
        if (!bpmClientInst) {
            vscode.window.showWarningMessage('BPM: Configure connection first');
            return;
        }

        let directive;
        if (nodeOrArg && nodeOrArg.directive) {
            directive = nodeOrArg.directive;
        } else if (nodeOrArg instanceof bpmTreeProvider_1.BpmDirectiveNode) {
            directive = nodeOrArg.directive;
        } else {
            vscode.window.showWarningMessage('BPM: Select a directive to pull');
            return;
        }

        const { code, hasCustomCode } = bpmClient_1.extractBpmCode(directive.Body);
        if (!hasCustomCode) {
            vscode.window.showWarningMessage(`BPM: "${directive.Name}" has no custom C# code — it uses widget actions only`);
            return;
        }

        await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: `Pulling BPM: ${directive.Name}...` },
            async () => {
                try {
                    const profileRoot = await getProfileStorageRoot();
                    if (!profileRoot) {
                        vscode.window.showWarningMessage('BPM: Storage location not set — pull cancelled.');
                        return;
                    }
                    const { filePath, typeLabel, functionDefinition } = await writeDirectiveFile(directive, code, profileRoot);

                    const doc = await vscode.workspace.openTextDocument(filePath);
                    await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
                    vscode.window.showInformationMessage(`BPM: Pulled ${typeLabel} directive "${directive.Name}"`);

                    // Kick off initial validation
                    if (functionDefinition) {
                        const mapping = fileMap.get(normalizeFsPath(filePath));
                        scheduleBpmValidation(filePath, mapping);
                    }
                } catch (err) {
                    vscode.window.showErrorMessage(`BPM Pull failed: ${err.message}`);
                }
            }
        );
    }));
    // Pushes a pulled directive file's code into its directive and verifies it
    // landed. Throws on failure. Shared by the push command and the Claude bridge.
    async function corePushDirective(filePath, mapping) {
        const fileContent = stripGeneratedHeader(fs.readFileSync(filePath, 'utf-8'));
        const source = mapping.source || 'BO';
        await bpmClientInst.saveBody(source, mapping.bpmMethodCode, mapping.directiveId, body => bpmClient_1.replaceBpmCode(body, fileContent));
        // Verify against the server copy
        const ts = await bpmClientInst.getBpmMethod(source, mapping.bpmMethodCode);
        const row = (ts?.BpDirective || []).find(d => d.DirectiveID === mapping.directiveId);
        const saved = row ? bpmClient_1.extractBpmCode(row.Body).code : null;
        if (saved === null || efxBody_1.normalizeCode(saved) !== efxBody_1.normalizeCode(fileContent)) {
            throw new Error('BPM push verification failed: server directive code does not match the file.');
        }
        recordBase(filePath, fileContent);
    }
    // ── BPM: Push Directive Code ──
    context.subscriptions.push(vscode.commands.registerCommand("efx.bpm.pushDirective", async (node) => {
        if (!bpmClientInst) {
            vscode.window.showWarningMessage('BPM: Configure connection first');
            return;
        }

        // Resolve from node (tree click) or active editor
        let filePath;
        let mapping;
        if (node && node.directive) {
            // Called from tree — find the pulled file
            const directive = node.directive;
            const typeLabel = bpmClient_1.directiveTypeLabel(bpmClient_1.bpmSourceOf(directive), directive.DirectiveType);
            const safeName = directive.Name.replace(/[^a-zA-Z0-9_\-. ]/g, '_');
            const profileRoot = await getProfileStorageRoot();
            if (!profileRoot) {
                vscode.window.showWarningMessage('BPM: Storage location not set — push cancelled.');
                return;
            }
            filePath = path.join(profileRoot, 'BPM', bpmMethodDirName(directive.BpMethodCode), `${typeLabel}_${safeName}.cs`);
            mapping = await resolveMapping(filePath);
        } else {
            // Called from command palette / active editor
            const editor = vscode.window.activeTextEditor;
            if (!editor) {
                vscode.window.showWarningMessage('BPM: No active file to push');
                return;
            }
            filePath = editor.document.uri.fsPath;
            mapping = await resolveMapping(filePath);
        }

        if (mapping?.isWidgetCode) {
            // Replacing "the first CustomCodeAction" would hit the wrong widget —
            // push into the exact node this file came from.
            await pushWidgetCodeFile(filePath, mapping);
            return;
        }

        if (!mapping || !mapping.isBpm) {
            vscode.window.showWarningMessage('BPM: This file is not a pulled BPM directive. Pull it first.');
            return;
        }

        if (!filePath || !fs.existsSync(filePath)) {
            vscode.window.showErrorMessage('BPM: File not found. Pull the directive first.');
            return;
        }

        const confirm = await vscode.window.showWarningMessage(
            `Push BPM directive to ${mapping.bpmMethodCode}?`,
            { modal: true },
            'Push'
        );
        if (confirm !== 'Push') return;

        await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: `Pushing BPM directive...` },
            async () => {
                try {
                    await saveOpenDocumentIfDirty(filePath);
                    await corePushDirective(filePath, mapping);

                    vscode.window.showInformationMessage(`BPM: Pushed directive to ${mapping.bpmMethodCode} ✓`);

                    // Re-validate after push
                    if (mapping.functionDefinition) {
                        scheduleBpmValidation(filePath, mapping);
                    }

                    // Invalidate cache so tree refreshes
                    const parts = mapping.bpmMethodCode.split('.');
                    // BpMethodCode = Erp.BO.JobEntry.Update -> SystemCode=ERP, ServiceKind=BO, ServiceName=JobEntry
                    if ((mapping.source || 'BO') !== 'BO') {
                        bpmTreeProvider.invalidateSource(mapping.source);
                    } else if (parts.length >= 3) {
                        bpmTreeProvider.invalidateService(parts[0].toUpperCase(), parts[1], parts[2]);
                    }
                } catch (err) {
                    vscode.window.showErrorMessage(`BPM Push failed: ${err.message}`);
                }
            }
        );
    }));
    // ── Shared helper: prompt for profile + company, return a KineticMetaFXClient ──
    // (used by stashed Kinetic commands — kept so uncommenting them works)
    async function pickKineticEnv(placeHolder) {
        const profiles = getProfiles();
        if (profiles.length < 1) {
            vscode.window.showWarningMessage("EFx: No profiles configured. Add profiles via Manage Profiles first.");
            return null;
        }
        const pick = await vscode.window.showQuickPick(
            profiles.map(p => ({ label: p.name, description: p.serverUrl, profile: p })),
            { placeHolder, ignoreFocusOut: true }
        );
        if (!pick) return null;

        let company;
        if (pick.profile.companies.length === 1) {
            company = pick.profile.companies[0];
        } else {
            company = await vscode.window.showQuickPick(
                pick.profile.companies,
                { placeHolder: `Company on ${pick.profile.name}`, ignoreFocusOut: true }
            );
        }
        if (!company) return null;

        const authProblem = await auth_1.preflight(pick.profile);
        if (authProblem) {
            vscode.window.showErrorMessage(`EFx: ${authProblem}`);
            return null;
        }
        return new kineticLayerClient_1.KineticMetaFXClient(auth_1.clientConfig(pick.profile, company));
    }

    // ── Kinetic App Commands (stashed — uncomment to re-enable) ──────────────
    /*
    context.subscriptions.push(vscode.commands.registerCommand("kinetic.transferApp", async () => {
        const sourceClient = await pickKineticEnv("Source environment (download app from)");
        if (!sourceClient) return;
        const appIdRaw = await vscode.window.showInputBox({ prompt: "App ID to transfer. Leave blank to browse available apps.", placeHolder: "Leave blank to see a list", ignoreFocusOut: true });
        if (appIdRaw === undefined) return;
        let viewId = appIdRaw.trim();
        if (!viewId) {
            let allApps;
            try { allApps = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: "Fetching app list…" }, () => sourceClient.listApps()); }
            catch (err) { vscode.window.showErrorMessage(`Kinetic: Failed to list apps: ${err.message}`); return; }
            if (allApps.length === 0) { vscode.window.showWarningMessage("Kinetic: No apps found on source."); return; }
            const appPick = await vscode.window.showQuickPick(allApps.map(a => ({ label: a.Id, description: a.Type || "", detail: a.SubType || "", id: a.Id })), { placeHolder: "Select app to transfer", ignoreFocusOut: true });
            if (!appPick) return;
            viewId = appPick.id;
        }
        let appContent;
        try { appContent = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Exporting ${viewId}…` }, () => sourceClient.exportApp(viewId)); }
        catch (err) { vscode.window.showErrorMessage(`Kinetic: Export failed: ${err.message}`); return; }
        if (!appContent) { vscode.window.showWarningMessage(`Kinetic: App "${viewId}" not found on source.`); return; }
        const targetClient = await pickKineticEnv("Target environment (import app to)");
        if (!targetClient) return;
        let exists = false;
        try { exists = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Checking if "${viewId}" exists on target…` }, () => targetClient.applicationExists(viewId)); } catch { }
        if (exists) { const confirm = await vscode.window.showWarningMessage(`App "${viewId}" already exists on the target. Overwrite it?`, { modal: true }, "Overwrite"); if (confirm !== "Overwrite") return; }
        try { await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Saving ${viewId} to target…` }, () => targetClient.saveApp(viewId, appContent.Files)); }
        catch (err) { vscode.window.showErrorMessage(`Kinetic: Save failed: ${err.message}`); return; }
        try { await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Publishing ${viewId} on target…` }, () => targetClient.publishApp(viewId, appContent.Files)); vscode.window.showInformationMessage(`Kinetic: App "${viewId}" transferred successfully.`); }
        catch (err) { vscode.window.showErrorMessage(`Kinetic: Publish failed: ${err.message}`); }
    }));

    context.subscriptions.push(vscode.commands.registerCommand("kinetic.transferLayers", async () => {
        const sourceClient = await pickKineticEnv("Source environment (download layers from)");
        if (!sourceClient) return;
        const appIdRaw = await vscode.window.showInputBox({ prompt: "App ID whose layers you want to transfer", placeHolder: "e.g. Erp.UI.SalesOrderEntry", ignoreFocusOut: true });
        if (appIdRaw == null || !appIdRaw.trim()) return;
        const viewId = appIdRaw.trim();
        const layerNamesInput = await vscode.window.showInputBox({ prompt: "Layer names to transfer (comma-separated). Leave blank to pick from a list.", placeHolder: "e.g. Company-EPIC, Site-MAIN  — or leave blank to browse", ignoreFocusOut: true });
        if (layerNamesInput === undefined) return;
        const requestedNames = layerNamesInput.split(",").map(s => s.trim()).filter(Boolean);
        let allLayers;
        try { allLayers = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Fetching layers for ${viewId}…` }, () => sourceClient.getLayers(viewId)); }
        catch (err) { vscode.window.showErrorMessage(`Kinetic: Failed to fetch layers: ${err.message}`); return; }
        if (allLayers.length === 0) { vscode.window.showWarningMessage(`Kinetic: No layers found for app "${viewId}" on source.`); return; }
        let selectedLayers;
        if (requestedNames.length > 0) {
            selectedLayers = allLayers.filter(l => requestedNames.includes(l.LayerName));
            const missing = requestedNames.filter(n => !allLayers.find(l => l.LayerName === n));
            if (missing.length > 0) vscode.window.showWarningMessage(`Kinetic: Layer(s) not found on source: ${missing.join(", ")}`);
            if (selectedLayers.length === 0) return;
        } else {
            const picks = await vscode.window.showQuickPick(allLayers.map(l => ({ label: l.LayerName || l.Id || "(unnamed)", description: l.TypeCode || "", detail: `Device: ${l.DeviceType || ""}  Published: ${l.IsPublished ? "Yes" : "No"}`, layer: l, picked: true })), { canPickMany: true, placeHolder: "Select layers to transfer", ignoreFocusOut: true });
            if (!picks || picks.length === 0) return;
            selectedLayers = picks.map(p => p.layer);
        }
        let exportedContent;
        try { exportedContent = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Exporting ${selectedLayers.length} layer(s)…` }, () => sourceClient.exportLayers(selectedLayers)); }
        catch (err) { vscode.window.showErrorMessage(`Kinetic: Export failed: ${err.message}`); return; }
        if (exportedContent == null) { vscode.window.showWarningMessage("Kinetic: Export returned empty — nothing to import."); return; }
        const targetClient = await pickKineticEnv("Target environment (import layers to)");
        if (!targetClient) return;
        try { await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Importing ${selectedLayers.length} layer(s) to target…` }, () => targetClient.importLayers(exportedContent, true)); vscode.window.showInformationMessage(`Kinetic: ${selectedLayers.length} layer(s) imported successfully.`); }
        catch (err) { vscode.window.showErrorMessage(`Kinetic: Import failed: ${err.message}`); }
    }));

    context.subscriptions.push(vscode.commands.registerCommand("kinetic.pullApp", async () => {
        const sourceClient = await pickKineticEnv("Environment to pull app from");
        if (!sourceClient) return;
        const appIdRaw = await vscode.window.showInputBox({ prompt: "App ID to pull. Leave blank to browse.", placeHolder: "e.g. Erp.UI.SalesOrderEntry — or leave blank", ignoreFocusOut: true });
        if (appIdRaw === undefined) return;
        let viewId = appIdRaw.trim();
        if (!viewId) {
            let allApps;
            try { allApps = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: "Fetching app list…" }, () => sourceClient.listApps()); }
            catch (err) { vscode.window.showErrorMessage(`Kinetic: Failed to list apps: ${err.message}`); return; }
            if (allApps.length === 0) { vscode.window.showWarningMessage("Kinetic: No apps found."); return; }
            const appPick = await vscode.window.showQuickPick(allApps.map(a => ({ label: a.Id, description: a.Type || "", detail: a.SubType || "", id: a.Id })), { placeHolder: "Select app to pull", ignoreFocusOut: true });
            if (!appPick) return;
            viewId = appPick.id;
        }
        let appContent;
        try { appContent = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Pulling ${viewId}…` }, () => sourceClient.exportApp(viewId)); }
        catch (err) { vscode.window.showErrorMessage(`Kinetic: Pull failed: ${err.message}`); return; }
        if (!appContent || !appContent.Files) { vscode.window.showWarningMessage(`Kinetic: App "${viewId}" returned no files.`); return; }
        const kineticDir = getKineticDir();
        const appDir = path.join(kineticDir, viewId);
        fs.mkdirSync(appDir, { recursive: true });
        for (const [filename, content] of Object.entries(appContent.Files)) {
            if (!content) continue;
            const safeName = (filename.endsWith(".json") || filename.endsWith(".jsonc")) ? filename : filename + ".json";
            const filePath = path.join(appDir, safeName);
            try { fs.writeFileSync(filePath, JSON.stringify(JSON.parse(content), null, 2), "utf-8"); } catch { fs.writeFileSync(filePath, content, "utf-8"); }
        }
        fs.writeFileSync(path.join(appDir, "_meta.json"), JSON.stringify({ viewId, serverUrl: sourceClient.config.serverUrl, company: sourceClient.config.company, pulledAt: new Date().toISOString() }, null, 2), "utf-8");
        const layoutPath = path.join(appDir, "layout.json");
        if (fs.existsSync(layoutPath)) { const doc = await vscode.workspace.openTextDocument(layoutPath); await vscode.window.showTextDocument(doc, vscode.ViewColumn.One); }
        vscode.window.showInformationMessage(`Kinetic: Pulled "${viewId}" — edit files in .kinetic/${viewId}/, then Push App when ready.`);
    }));

    context.subscriptions.push(vscode.commands.registerCommand("kinetic.pushApp", async () => {
        const kineticDir = getKineticDir();
        let viewId = null, appDir = null;
        const editor = vscode.window.activeTextEditor;
        if (editor) {
            const filePath = editor.document.uri.fsPath;
            if (filePath.startsWith(kineticDir + path.sep)) {
                const parts = path.relative(kineticDir, filePath).split(path.sep);
                if (parts.length >= 1) { viewId = parts[0]; appDir = path.join(kineticDir, viewId); }
            }
        }
        if (!appDir || !viewId) { vscode.window.showWarningMessage("Kinetic: Open a file from a pulled app folder first (Pull App to get one)."); return; }
        const files = {};
        for (const filename of fs.readdirSync(appDir)) {
            if (filename === "_meta.json") continue;
            try { files[filename] = fs.readFileSync(path.join(appDir, filename), "utf-8"); } catch { }
        }
        if (Object.keys(files).length === 0) { vscode.window.showErrorMessage(`Kinetic: No app files found in .kinetic/${viewId}/`); return; }
        const targetClient = await pickKineticEnv("Target environment to push app to");
        if (!targetClient) return;
        let exists = false;
        try { exists = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Checking if "${viewId}" exists on target…` }, () => targetClient.applicationExists(viewId)); } catch { }
        if (exists) { const confirm = await vscode.window.showWarningMessage(`App "${viewId}" already exists on the target. Overwrite?`, { modal: true }, "Overwrite"); if (confirm !== "Overwrite") return; }
        try { await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Saving ${viewId} to target…` }, () => targetClient.saveApp(viewId, files)); }
        catch (err) { vscode.window.showErrorMessage(`Kinetic: Save failed: ${err.message}`); return; }
        try { await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `Publishing ${viewId} on target…` }, () => targetClient.publishApp(viewId, files)); vscode.window.showInformationMessage(`Kinetic: App "${viewId}" pushed and published ✓`); }
        catch (err) { vscode.window.showErrorMessage(`Kinetic: Publish failed: ${err.message}`); }
    }));
    */
    // ── DIAGNOSTIC: dump widget XAML for a BPM directive ──────────────────────
    // ── DEV: Dump a library's function bodies ──
    // Widget-based functions are new territory — this shows exactly what shape
    // Epicor returns for each one so a mis-detection is easy to spot.
    context.subscriptions.push(vscode.commands.registerCommand("efx.dev.dumpFunctionBody", async () => {
        if (!client) {
            vscode.window.showErrorMessage("EFx: Not connected — configure a profile first.");
            return;
        }
        const libraryId = await vscode.window.showInputBox({
            prompt: "Library ID to dump",
            ignoreFocusOut: true,
        });
        if (!libraryId) return;

        const out = vscode.window.createOutputChannel("EFx Function Body Dump");
        out.show(true);
        out.appendLine(`Fetching ${libraryId}...`);
        try {
            const ts = await client.getLibrary(libraryId.trim());
            const fns = ts?.EfxFunction || [];
            out.appendLine(`Got ${fns.length} function(s)\n`);
            for (const fn of fns) {
                const desc = efxBody_1.describeBody(fn.Body);
                out.appendLine("=".repeat(70));
                out.appendLine(`${fn.FunctionID}  Kind=${fn.Kind}  → ${efxBody_1.bodyKindLabel(desc)}`);
                if (desc.kind === "flow") {
                    out.appendLine(`  envelope property: ${desc.xamlProp || "(raw XAML)"}`);
                    for (const n of desc.flow.codeNodes) {
                        out.appendLine(`  code widget ${n.id} (${n.label}), ${n.code.split("\n").length} lines`);
                    }
                }
                out.appendLine("  --- raw Body ---");
                out.appendLine(fn.Body || "(empty)");
                out.appendLine("");
            }
        } catch (err) {
            out.appendLine(`ERROR: ${err.message}`);
        }
    }));

    context.subscriptions.push(vscode.commands.registerCommand("efx.dev.dumpBpmXaml", async () => {
        if (!bpmClientInst) {
            vscode.window.showErrorMessage("EFx: Not connected — configure a profile first.");
            return;
        }
        const methodCode = await vscode.window.showInputBox({
            prompt: "BPM method code",
            value: "Erp.BO.Labor.Update",
            ignoreFocusOut: true,
        });
        if (!methodCode) return;

        const out = vscode.window.createOutputChannel("EFx Widget XAML Dump");
        out.show(true);
        out.appendLine(`Fetching ${methodCode}...`);

        try {
            const dumpSource = bpmClient_1.inferBpmSource(methodCode.trim());
            const ts = await bpmClientInst.getBpmMethod(dumpSource, methodCode.trim());
            const dirs = ts?.BpDirective || [];
            out.appendLine(`Got ${dirs.length} directive(s)\n`);

            for (const d of dirs) {
                const typeLabel = bpmClient_1.directiveTypeLabel(dumpSource, d.DirectiveType);
                out.appendLine("=".repeat(70));
                out.appendLine(`[${typeLabel}] "${d.Name}"  enabled=${d.IsEnabled}  group=${d.DirectiveGroup || "(none)"}`);

                if (!d.Body) { out.appendLine("  (no body)"); continue; }

                // Find all action element types present
                const elementTypes = [...new Set([...d.Body.matchAll(/<(\w+Action)\b/g)].map(m => m[1]))];
                out.appendLine(`  Action elements: ${elementTypes.join(", ") || "(none found)"}`);

                // Find all CustomCodeAction Code= values
                let searchFrom = 0, actionIdx = 0;
                while (true) {
                    const idx = d.Body.indexOf("CustomCodeAction", searchFrom);
                    if (idx < 0) break;
                    const codeAttr = 'Code="';
                    const codeStart = d.Body.indexOf(codeAttr, idx);
                    if (codeStart < 0) { searchFrom = idx + 1; continue; }
                    const valueStart = codeStart + codeAttr.length;
                    let valueEnd = valueStart;
                    while (valueEnd < d.Body.length) {
                        if (d.Body[valueEnd] === '"') break;
                        if (d.Body[valueEnd] === '&') { const s = d.Body.indexOf(';', valueEnd); if (s < 0) break; valueEnd = s + 1; continue; }
                        valueEnd++;
                    }
                    const encoded = d.Body.slice(valueStart, valueEnd);
                    const code = bpmClient_1.xmlDecode(encoded);
                    out.appendLine(`\n  --- CustomCodeAction[${actionIdx++}] ---`);
                    out.appendLine(code);
                    searchFrom = valueEnd + 1;
                }

                if (actionIdx === 0) {
                    out.appendLine("\n  No CustomCodeAction found — full XAML body:");
                    out.appendLine(d.Body);
                }
            }
        } catch (err) {
            out.appendLine(`ERROR: ${err.message}`);
        }
    }));
    context.subscriptions.push(vscode.commands.registerCommand("efx.compareLibraries", () => {
        ComparePanel.show(context);
    }));
    // -- Find in Functions (Cmd+F across the whole library) --
    context.subscriptions.push(vscode.commands.registerCommand("efx.searchFunctions", async () => {
        await openFunctionSearch(client, {});
    }));
    // Same popout, scoped to the right-clicked library.
    context.subscriptions.push(vscode.commands.registerCommand("efx.searchInLibrary", async (node) => {
        await openFunctionSearch(client, { libraryId: node?.library?.LibraryID || node?.libraryId });
    }));

    // ── Claude bridge (EFx MCP server in mcp/) ──
    // Everything the bridge may touch, passed explicitly. Getters for anything
    // reassigned on profile switch.
    const claudeApi = {
        context,
        getClient: () => client,
        getBpmClient: () => bpmClientInst,
        treeProvider: () => treeProvider,
        bpmTreeProvider: () => bpmTreeProvider,
        clientReady: () => clientReady,
        getProfiles, setProfiles, getActiveProfileName, setActiveProfileName, getActiveProfile, getActiveCompany,
        profileRootNoPrompt, profileSecretKey,
        activateProfile: name => activateProfile(context, name),
        applyActiveCompany: company => applyActiveCompany(context, company),
        normalizeFsPath, stripGeneratedHeaderInfo, formatBOUpdErrors, bpmMethodDirName,
        resolveMapping, pushWidgetCodeFile,
        pushFunctionCommand: node => vscode.commands.executeCommand("efx.pushFunction", node, true),
        buildLibraryFiles, writePulledFiles, collectAllLibraryFiles,
        writeDirectiveFile, corePushDirective, writeWidgetFile, recordBase,
        coreCreateFunction, coreDeleteFunction, coreCreateLibrary, coreAddReference, coreSetTableUpdatable,
        efxDiagnostics, pulledTablesets, clearSearchCache,
    };
    new ClaudeBridge(context, claudeApi, claudeOps_1.buildOps(claudeApi)).start();
}
// ─────────────────────────────────────────────────────────────────────────────
// Profile management
// ─────────────────────────────────────────────────────────────────────────────
//
// Settings:
//   efx.profiles        — array of { name, serverUrl, username, companies[], allCompaniesId?,
//                          authType?: "basic" | "entra" (missing = basic),
//                          clientId?, tenantId?, scope? (entra only, not secrets) }
//   efx.activeProfile   — name of current profile
//   efx.activeCompany   — currently selected company within active profile
//
// SecretStorage (per-profile):
//   efx.profile.<name>.password
//   efx.profile.<name>.apiKey
// ─────────────────────────────────────────────────────────────────────────────
const PROFILE_INPUT_OPTS = { ignoreFocusOut: true };
function getProfiles() {
    const config = vscode.workspace.getConfiguration("efx");
    const profiles = config.get("profiles");
    return Array.isArray(profiles) ? profiles : [];
}
async function setProfiles(profiles) {
    const config = vscode.workspace.getConfiguration("efx");
    await config.update("profiles", profiles, vscode.ConfigurationTarget.Global);
}
function getActiveProfileName() {
    return vscode.workspace.getConfiguration("efx").get("activeProfile") || "";
}
async function setActiveProfileName(name) {
    const config = vscode.workspace.getConfiguration("efx");
    await config.update("activeProfile", name, vscode.ConfigurationTarget.Global);
}
function getActiveCompany() {
    return vscode.workspace.getConfiguration("efx").get("activeCompany") || "";
}
async function setActiveCompany(company) {
    const config = vscode.workspace.getConfiguration("efx");
    await config.update("activeCompany", company, vscode.ConfigurationTarget.Global);
}
function getActiveProfile() {
    const name = getActiveProfileName();
    if (!name) return null;
    return getProfiles().find(p => p.name === name) || null;
}
function profileSecretKey(profileName, kind) {
    return `efx.profile.${profileName}.${kind}`;
}
// Profiles saved before authType existed have none — they're basic. No migration.
const authTypeOf = auth_1.authTypeOf;
// Tabbed settings panel (General / Authentication / Integrations). null = new profile.
function openProfilePanel(context, profileName) {
    ProfilePanel.open(context, {
        getProfiles, setProfiles, getActiveProfileName, setActiveProfileName,
        getActiveCompany, setActiveCompany,
        activateProfile: name => activateProfile(context, name),
        profileSecretKey, profileRootNoPrompt, authTypeOf,
        EpicorClient: epicorClient_1.EpicorClient,
        auth: auth_1,
    }, profileName);
}
// Updates the inline description shown next to "EFx Libraries" / "BPM Methods"
// in the view title bar. Format: "Profile / Company". Empty when no active profile.
function updateViewDescriptions() {
    const profileName = getActiveProfileName();
    const company = getActiveCompany();
    const desc = (profileName && company)
        ? `${profileName} / ${company}`
        : (profileName ? profileName : "");
    if (efxLibrariesView) efxLibrariesView.description = desc;
    if (bpmMethodsView) bpmMethodsView.description = desc;
}

async function openProfileManager(context) {
    const profiles = getProfiles();
    const activeName = getActiveProfileName();
    const items = [];
    items.push({
        label: "$(add) New Profile…",
        description: "Create a new Epicor environment profile",
        action: "new",
    });
    for (const p of profiles) {
        const isActive = p.name === activeName;
        items.push({
            label: `${isActive ? "$(check) " : "$(blank) "}${p.name}`,
            description: p.serverUrl || "",
            detail: `${p.username || "(no user)"} • ${(p.companies || []).join(", ") || "no companies"}`,
            action: "use",
            profileName: p.name,
        });
    }
    if (profiles.length > 0) {
        items.push({ label: "$(settings-gear) Profile Settings…", description: "Edit any profile in the settings panel", action: "edit" });
        items.push({ label: "$(trash) Delete Profile…", action: "delete" });
    }
    items.push({ label: "$(history) Classic wizard…", description: "Old step-by-step editor (fallback)", action: "classic" });
    const pick = await vscode.window.showQuickPick(items, {
        placeHolder: profiles.length === 0
            ? "No profiles yet — create your first one"
            : `Select a profile to activate, or manage profiles (${profiles.length} configured)`,
        ignoreFocusOut: true,
    });
    if (!pick) return;
    if (pick.action === "new") {
        openProfilePanel(context, null);
    }
    else if (pick.action === "use") {
        await activateProfile(context, pick.profileName);
    }
    else if (pick.action === "edit") {
        // Panel has its own profile picker — open on the active one.
        openProfilePanel(context, activeName || profiles[0].name);
    }
    else if (pick.action === "delete") {
        const target = await pickProfile("Select profile to delete");
        if (target) await deleteProfile(context, target);
    }
    else if (pick.action === "classic") {
        const target = await vscode.window.showQuickPick(
            [{ label: "$(add) New profile", name: null }, ...profiles.map(p => ({ label: p.name, name: p.name }))],
            { placeHolder: "Classic wizard — new or edit", ignoreFocusOut: true }
        );
        if (!target) return;
        if (target.name) await editProfile(context, target.name);
        else await createProfile(context);
    }
}

async function pickProfile(placeHolder) {
    const profiles = getProfiles();
    if (profiles.length === 0) {
        vscode.window.showInformationMessage("EFx: No profiles configured.");
        return null;
    }
    const pick = await vscode.window.showQuickPick(
        profiles.map(p => ({
            label: p.name,
            description: p.serverUrl || "",
            detail: p.username || "",
            profileName: p.name,
        })),
        { placeHolder, ignoreFocusOut: true }
    );
    return pick ? pick.profileName : null;
}

async function createProfile(context) {
    const draft = {
        name: "",
        serverUrl: "",
        username: "",
        companies: [],
    };
    const ok = await runProfileEditor(context, draft, /*isNew*/ true);
    if (!ok) return;
    const profiles = getProfiles();
    if (profiles.some(p => p.name === draft.name)) {
        vscode.window.showErrorMessage(`EFx: Profile "${draft.name}" already exists.`);
        return;
    }
    profiles.push(draft);
    await setProfiles(profiles);
    // Auto-activate if first profile or user confirms
    if (profiles.length === 1 || await confirmActivate(draft.name)) {
        await activateProfile(context, draft.name);
    }
    else {
        vscode.window.showInformationMessage(`EFx: Profile "${draft.name}" saved.`);
    }
}

async function confirmActivate(name) {
    const pick = await vscode.window.showQuickPick(
        [{ label: "Activate now", value: true }, { label: "Save only", value: false }],
        { placeHolder: `Activate profile "${name}"?`, ignoreFocusOut: true }
    );
    return pick ? pick.value : false;
}

async function editProfile(context, profileName) {
    const profiles = getProfiles();
    const idx = profiles.findIndex(p => p.name === profileName);
    if (idx < 0) return;
    const draft = JSON.parse(JSON.stringify(profiles[idx]));
    const originalName = draft.name;
    const ok = await runProfileEditor(context, draft, /*isNew*/ false);
    if (!ok) return;
    // If renamed, move secrets
    if (draft.name !== originalName) {
        const oldPwd = await context.secrets.get(profileSecretKey(originalName, "password"));
        const oldKey = await context.secrets.get(profileSecretKey(originalName, "apiKey"));
        if (oldPwd) await context.secrets.store(profileSecretKey(draft.name, "password"), oldPwd);
        if (oldKey) await context.secrets.store(profileSecretKey(draft.name, "apiKey"), oldKey);
        await context.secrets.delete(profileSecretKey(originalName, "password"));
        await context.secrets.delete(profileSecretKey(originalName, "apiKey"));
        if (getActiveProfileName() === originalName) {
            await setActiveProfileName(draft.name);
        }
    }
    profiles[idx] = draft;
    await setProfiles(profiles);
    // Reload client if this is active
    if (getActiveProfileName() === draft.name) {
        await activateProfile(context, draft.name);
    }
    else {
        vscode.window.showInformationMessage(`EFx: Profile "${draft.name}" updated.`);
    }
}

async function deleteProfile(context, profileName) {
    const confirm = await vscode.window.showWarningMessage(
        `Delete profile "${profileName}"? This will remove its stored credentials.`,
        { modal: true },
        "Delete"
    );
    if (confirm !== "Delete") return;
    const profiles = getProfiles().filter(p => p.name !== profileName);
    await setProfiles(profiles);
    await context.secrets.delete(profileSecretKey(profileName, "password"));
    await context.secrets.delete(profileSecretKey(profileName, "apiKey"));
    if (getActiveProfileName() === profileName) {
        await setActiveProfileName("");
        await setActiveCompany("");
        client = null;
        bpmClientInst = null;
        treeProvider.setClient(null);
        bpmTreeProvider.setClient(null);
        updateViewDescriptions();
    }
    vscode.window.showInformationMessage(`EFx: Profile "${profileName}" deleted.`);
}

// Edits a profile draft in place. Returns true if completed, false if cancelled.
async function runProfileEditor(context, draft, isNew) {
    // Step 1: name
    const name = await vscode.window.showInputBox({
        ...PROFILE_INPUT_OPTS,
        prompt: isNew ? "Profile name (e.g. Dev, Prod, Pilot)" : "Profile name",
        value: draft.name,
        validateInput: (v) => {
            if (!v || !v.trim()) return "Name is required";
            if (!/^[A-Za-z0-9_\-. ]+$/.test(v)) return "Use letters, numbers, space, dash, dot, underscore";
            return null;
        },
    });
    if (name === undefined) return false;
    draft.name = name.trim();

    // Step 2: server URL
    const serverUrl = await vscode.window.showInputBox({
        ...PROFILE_INPUT_OPTS,
        prompt: "Epicor Server URL",
        value: draft.serverUrl,
        placeHolder: "https://your-epicor-server/your-app",
        validateInput: (v) => (!v || !v.trim()) ? "Server URL is required" : null,
    });
    if (serverUrl === undefined) return false;
    draft.serverUrl = serverUrl.trim();

    // Step 2b: auth type (+ Entra app details)
    if (!(await promptAuthFields(draft))) return false;
    const isBasic = authTypeOf(draft) === "basic";

    // Step 3: username. Entra profiles still need the Epicor user ID for
    // UserFile company discovery and the layer preview session.
    const username = await vscode.window.showInputBox({
        ...PROFILE_INPUT_OPTS,
        prompt: isBasic ? "Username" : "Epicor user ID (sign-in itself goes through Entra)",
        value: draft.username,
        validateInput: (v) => (!v || !v.trim()) ? "Username is required" : null,
    });
    if (username === undefined) return false;
    draft.username = username.trim();

    // Step 4: password — only prompt for new profiles, or if user opts in for edits.
    // Track the resolved password locally so we can use it for company discovery
    // without an extra SecretStorage round-trip.
    // Entra profiles have no password — skip the step entirely.
    let resolvedPassword = (isNew || !isBasic)
        ? null
        : await context.secrets.get(profileSecretKey(draft.name, "password"));
    let promptForPassword = isNew && isBasic;
    if (!isNew && isBasic) {
        const pwdChoice = await vscode.window.showQuickPick(
            [
                { label: "Keep existing password", value: false },
                { label: "Change password", value: true },
            ],
            { placeHolder: "Password", ignoreFocusOut: true }
        );
        if (!pwdChoice) return false;
        promptForPassword = pwdChoice.value;
    }
    if (promptForPassword) {
        const password = await vscode.window.showInputBox({
            ...PROFILE_INPUT_OPTS,
            prompt: `Password for ${draft.username}`,
            password: true,
            validateInput: (v) => (!v) ? "Password is required" : null,
        });
        if (password === undefined) return false;
        await context.secrets.store(profileSecretKey(draft.name, "password"), password);
        resolvedPassword = password;
    }

    // Step 5: API key
    let resolvedApiKey = isNew
        ? ""
        : ((await context.secrets.get(profileSecretKey(draft.name, "apiKey"))) || "");
    let promptForApiKey = isNew;
    if (!isNew) {
        const keyChoice = await vscode.window.showQuickPick(
            [
                { label: "Keep existing API key", value: false },
                { label: "Change API key", value: true },
                { label: "Clear API key", value: "clear" },
            ],
            { placeHolder: "API Key", ignoreFocusOut: true }
        );
        if (!keyChoice) return false;
        if (keyChoice.value === "clear") {
            await context.secrets.delete(profileSecretKey(draft.name, "apiKey"));
            resolvedApiKey = "";
            promptForApiKey = false;
        }
        else {
            promptForApiKey = keyChoice.value === true;
        }
    }
    if (promptForApiKey) {
        const apiKey = await vscode.window.showInputBox({
            ...PROFILE_INPUT_OPTS,
            prompt: "API Key (leave blank if not required)",
            password: true,
            value: "",
        });
        if (apiKey === undefined) return false;
        await context.secrets.store(profileSecretKey(draft.name, "apiKey"), apiKey || "");
        resolvedApiKey = apiKey || "";
    }

    // Step 6: companies — try auto-discovery first, fall back to manual.
    const companiesResult = await resolveCompanies(context, draft, resolvedPassword, resolvedApiKey);
    if (companiesResult === undefined) return false;
    draft.companies = companiesResult;

    // Step 7: auto-push on save
    const autoPushPick = await vscode.window.showQuickPick(
        [
            { label: "No — push manually", value: false },
            { label: "Yes — auto-push on file save", value: true },
        ],
        { placeHolder: "Auto-push changes to Epicor when you save a .cs file?", ignoreFocusOut: true }
    );
    if (autoPushPick === undefined) return false;
    draft.autoPush = autoPushPick.value;

    // Step 8: auto-clean local file on close
    const autoCleanPick = await vscode.window.showQuickPick(
        [
            { label: "No — keep the local file after closing", value: false },
            { label: "Yes — delete the local file when its tab is closed (only if fully saved)", value: true },
        ],
        { placeHolder: "Delete the local .cs file automatically when you close it?", ignoreFocusOut: true }
    );
    if (autoCleanPick === undefined) return false;
    draft.autoClean = autoCleanPick.value;

    // Claude's permissions are set in the profile editor (EFx: Manage Profiles).
    return true;
}
// Asks basic vs entra; for entra also clientId / tenantId / scope. None of these
// are secrets, so they live on the profile in settings. Switching back to basic
// drops the Entra fields. Returns false on cancel.
async function promptAuthFields(draft) {
    const current = authTypeOf(draft);
    const pick = await vscode.window.showQuickPick(
        [
            { label: "Basic — username + password", description: current === "basic" ? "current" : "", value: "basic" },
            { label: "Entra SSO — Microsoft sign-in (cloud)", description: current === "entra" ? "current" : "", value: "entra" },
        ],
        { placeHolder: "Authentication", ignoreFocusOut: true }
    );
    if (!pick) return false;
    draft.authType = pick.value;
    if (pick.value === "basic") {
        delete draft.clientId;
        delete draft.tenantId;
        delete draft.scope;
        return true;
    }
    const GUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const DOMAIN_RE = /^[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
    const clientId = await vscode.window.showInputBox({
        ...PROFILE_INPUT_OPTS,
        prompt: "Entra client ID — the Kinetic native app registration",
        value: draft.clientId || "",
        validateInput: (v) => GUID_RE.test((v || "").trim()) ? null : "Client ID must be a GUID",
    });
    if (clientId === undefined) return false;
    const tenantId = await vscode.window.showInputBox({
        ...PROFILE_INPUT_OPTS,
        prompt: "Entra tenant ID (GUID) or domain",
        value: draft.tenantId || "",
        validateInput: (v) => {
            const t = (v || "").trim();
            return (GUID_RE.test(t) || DOMAIN_RE.test(t)) ? null : "Tenant must be a GUID or a domain";
        },
    });
    if (tenantId === undefined) return false;
    const scope = await vscode.window.showInputBox({
        ...PROFILE_INPUT_OPTS,
        prompt: "API scope",
        placeHolder: "api://<webAppId>/<scopeName>",
        value: draft.scope || "",
        validateInput: (v) => {
            const s = (v || "").trim();
            if (!s) return "Scope is required";
            if (/\s/.test(s)) return "One scope, no spaces";
            return null;
        },
    });
    if (scope === undefined) return false;
    draft.clientId = clientId.trim();
    draft.tenantId = tenantId.trim();
    draft.scope = scope.trim();
    return true;
}
// Resolves the company list for a profile draft.
// On new profiles → asks for a default/seed company, fetches the list, multi-selects.
// On edits → offers re-fetch, multi-select from existing, or manual entry.
// Returns array of company codes, or undefined if cancelled.
async function resolveCompanies(context, draft, password, apiKey) {
    const isNew = !draft.companies || draft.companies.length === 0;

    // For edits, ask what they want to do.
    let action;
    if (isNew) {
        action = "fetch";
    }
    else {
        const items = [];
        // Only offer "switch active" when this draft IS the active profile
        // and has 2+ companies. Otherwise it's meaningless.
        const isActiveProfile = getActiveProfileName() === draft.name;
        const currentActiveCompany = getActiveCompany();
        if (isActiveProfile && draft.companies.length > 1) {
            items.push({
                label: "$(arrow-right) Switch active company",
                description: `currently ${currentActiveCompany || "(none)"}`,
                value: "switch",
            });
        }
        items.push({ label: "$(check) Keep current selection", description: (draft.companies || []).join(", "), value: "keep" });
        items.push({ label: "$(refresh) Re-fetch from server", description: "Discover companies again via UserFile", value: "fetch" });
        items.push({ label: "$(list-selection) Pick from current list", description: "Multi-select among already saved companies", value: "pick" });
        items.push({ label: "$(edit) Enter manually", description: "Comma-separated list", value: "manual" });
        const choice = await vscode.window.showQuickPick(items, { placeHolder: "Companies", ignoreFocusOut: true });
        if (!choice) return undefined;
        action = choice.value;
        if (action === "keep") return draft.companies;
        if (action === "switch") {
            // Switch active company without modifying the list.
            const target = await vscode.window.showQuickPick(
                draft.companies.map(c => ({
                    label: `${c === currentActiveCompany ? "$(check) " : "$(blank) "}${c}`,
                    company: c,
                })),
                { placeHolder: `Active company (profile: ${draft.name})`, ignoreFocusOut: true }
            );
            if (!target) return undefined;
            if (target.company !== currentActiveCompany) {
                await applyActiveCompany(context, target.company);
            }
            return draft.companies; // list unchanged
        }
    }

    if (action === "fetch") {
        const fetched = await fetchCompaniesFlow(draft, password, apiKey);
        if (fetched === undefined) return undefined;
        return fetched;
    }

    if (action === "pick") {
        const picked = await multiPickCompanies(draft.companies, draft.companies);
        return picked; // may be undefined on cancel
    }

    // Manual entry
    return await manualCompaniesInput(draft.companies);
}

async function fetchCompaniesFlow(draft, password, apiKey) {
    if (!password) {
        vscode.window.showWarningMessage("EFx: Cannot fetch companies — no password available. Falling back to manual entry.");
        return await manualCompaniesInput(draft.companies);
    }

    // Ask for a seed/default company to authenticate against.
    const seedDefault = (draft.companies && draft.companies[0]) || "";
    const seedCompany = await vscode.window.showInputBox({
        ...PROFILE_INPUT_OPTS,
        prompt: "Default company (used to authenticate the discovery call)",
        placeHolder: "your default company code",
        value: seedDefault,
        validateInput: (v) => (!v || !v.trim()) ? "Default company is required" : null,
    });
    if (seedCompany === undefined) return undefined;
    const seed = seedCompany.trim();

    let fetched;
    try {
        fetched = await vscode.window.withProgress(
            { location: vscode.ProgressLocation.Notification, title: `Fetching companies for ${draft.username}...` },
            async () => {
                const tempClient = new epicorClient_1.EpicorClient(auth_1.draftBasicConfig({
                    serverUrl: draft.serverUrl,
                    company: seed,
                    username: draft.username,
                    password,
                    apiKey,
                }));
                return await tempClient.getUserCompanies();
            }
        );
    }
    catch (err) {
        const fallback = await vscode.window.showErrorMessage(
            `EFx: Could not fetch companies — ${err.message}`,
            { modal: false },
            "Enter Manually",
            "Cancel"
        );
        if (fallback !== "Enter Manually") return undefined;
        return await manualCompaniesInput([seed]);
    }

    if (!fetched || fetched.length === 0) {
        const fallback = await vscode.window.showWarningMessage(
            `EFx: Server returned no companies for user "${draft.username}". Enter manually?`,
            "Enter Manually",
            "Cancel"
        );
        if (fallback !== "Enter Manually") return undefined;
        return await manualCompaniesInput([seed]);
    }

    // Multi-select with all pre-checked, but ensure the seed is present.
    const all = Array.from(new Set([seed, ...fetched]));
    const picked = await multiPickCompanies(all, all);
    return picked;
}

async function multiPickCompanies(allCompanies, preselected) {
    const preset = new Set(preselected || []);
    const items = allCompanies.map(c => ({
        label: c,
        picked: preset.has(c),
    }));
    const picked = await vscode.window.showQuickPick(items, {
        canPickMany: true,
        placeHolder: "Select companies to include in this profile",
        ignoreFocusOut: true,
    });
    if (!picked) return undefined;
    if (picked.length === 0) {
        vscode.window.showWarningMessage("EFx: At least one company is required.");
        return undefined;
    }
    return picked.map(p => p.label);
}

async function manualCompaniesInput(existing) {
    const companiesStr = await vscode.window.showInputBox({
        ...PROFILE_INPUT_OPTS,
        prompt: "Companies (comma-separated)",
        value: (existing || []).join(", "),
        validateInput: (v) => {
            if (!v || !v.trim()) return "At least one company is required";
            const list = v.split(",").map(s => s.trim()).filter(Boolean);
            if (list.length === 0) return "At least one company is required";
            return null;
        },
    });
    if (companiesStr === undefined) return undefined;
    return companiesStr.split(",").map(s => s.trim()).filter(Boolean);
}

async function activateProfile(context, profileName) {
    const profile = getProfiles().find(p => p.name === profileName);
    if (!profile) {
        vscode.window.showErrorMessage(`EFx: Profile "${profileName}" not found.`);
        return;
    }
    const authProblem = await auth_1.preflight(profile);
    if (authProblem) {
        vscode.window.showErrorMessage(`EFx: ${authProblem}`);
        return;
    }
    // Pick company: keep current if still valid for this profile, else first
    let activeCompany = getActiveCompany();
    if (!profile.companies.includes(activeCompany)) {
        activeCompany = profile.companies[0];
    }
    await setActiveProfileName(profileName);
    await setActiveCompany(activeCompany);
    client = new epicorClient_1.EpicorClient(auth_1.clientConfig(profile, activeCompany));
    treeProvider.setClient(client);
    bpmClientInst = new bpmClient_1.BpmClient(client);
    bpmTreeProvider.setClient(bpmClientInst);
    await treeProvider.refresh();
    updateViewDescriptions();
    vscode.window.showInformationMessage(`EFx: Active profile "${profileName}" (company ${activeCompany})`);
}

async function switchActiveProfile(context) {
    const profiles = getProfiles();
    if (profiles.length === 0) {
        const pick = await vscode.window.showInformationMessage(
            "EFx: No profiles configured. Create one?",
            "Create Profile"
        );
        if (pick === "Create Profile") {
            await openProfileManager(context);
        }
        return;
    }
    const activeName = getActiveProfileName();
    const target = await vscode.window.showQuickPick(
        profiles.map(p => ({
            label: `${p.name === activeName ? "$(check) " : "$(blank) "}${p.name}`,
            description: p.serverUrl || "",
            profileName: p.name,
        })),
        { placeHolder: "Switch to profile", ignoreFocusOut: true }
    );
    if (!target) return;
    await activateProfile(context, target.profileName);
}

async function switchActiveCompany(context) {
    const profile = getActiveProfile();
    if (!profile) {
        vscode.window.showWarningMessage("EFx: No active profile. Manage Profiles first.");
        return;
    }
    if (!profile.companies || profile.companies.length === 0) {
        vscode.window.showWarningMessage(`EFx: Profile "${profile.name}" has no companies configured. Edit the profile to add some.`);
        return;
    }
    if (profile.companies.length === 1) {
        vscode.window.showInformationMessage(`EFx: Only one company in profile "${profile.name}" (${profile.companies[0]}).`);
        return;
    }
    const current = getActiveCompany();
    const target = await vscode.window.showQuickPick(
        profile.companies.map(c => ({
            label: `${c === current ? "$(check) " : "$(blank) "}${c}`,
            company: c,
        })),
        { placeHolder: `Active company (profile: ${profile.name})`, ignoreFocusOut: true }
    );
    if (!target) return;
    if (target.company === current) return; // no-op
    await applyActiveCompany(context, target.company);
}

// Shared helper: change the active company and rebuild the client.
// Used by switchActiveCompany and by the profile editor.
async function applyActiveCompany(context, company) {
    const profile = getActiveProfile();
    if (!profile) return;
    if (!profile.companies.includes(company)) {
        vscode.window.showErrorMessage(`EFx: "${company}" is not in profile "${profile.name}".`);
        return;
    }
    const authProblem = await auth_1.preflight(profile);
    if (authProblem) {
        vscode.window.showErrorMessage(`EFx: ${authProblem}`);
        return;
    }
    await setActiveCompany(company);
    client = new epicorClient_1.EpicorClient(auth_1.clientConfig(profile, company));
    treeProvider.setClient(client);
    bpmClientInst = new bpmClient_1.BpmClient(client);
    bpmTreeProvider.setClient(bpmClientInst);
    await treeProvider.refresh();
    updateViewDescriptions();
    vscode.window.showInformationMessage(`EFx: Active company → ${company}`);
}

// Resolves (prompting once, if needed) the root folder EFx uses to cache
// pulled functions/directives. Independent of whatever workspace happens to
// be open — never silently defaults, always asks the first time.
async function getBaseStorageDir() {
    const config = vscode.workspace.getConfiguration('efx');
    const configured = config.get('storageLocation');
    if (configured && String(configured).trim()) {
        return String(configured).trim();
    }
    const choice = await vscode.window.showQuickPick(
        [
            { label: "Use default location (VS Code internal storage)", value: "default" },
            { label: "Choose a folder...", value: "custom" },
        ],
        { placeHolder: "EFx: Where should pulled functions and BPM directives be stored?", ignoreFocusOut: true }
    );
    if (!choice) return null;
    let resolved;
    if (choice.value === "default") {
        resolved = path.join(extensionContext.globalStorageUri.fsPath, "EpicorExtension");
    }
    else {
        const picked = await vscode.window.showOpenDialog({
            canSelectFolders: true,
            canSelectFiles: false,
            canSelectMany: false,
            openLabel: "Select EFx Storage Folder",
        });
        if (!picked || picked.length === 0) return null;
        resolved = path.join(picked[0].fsPath, "EpicorExtension");
    }
    fs.mkdirSync(resolved, { recursive: true });
    await config.update('storageLocation', resolved, vscode.ConfigurationTarget.Global);
    vscode.window.showInformationMessage(`EFx: Storage location set to ${resolved}`);
    return resolved;
}
// <base>/<ProfileName>/ — everything for the active profile lives under here.
async function getProfileStorageRoot() {
    const base = await getBaseStorageDir();
    if (!base) return null;
    const profileName = getActiveProfileName() || "Default";
    const safeProfile = profileName.replace(/[^a-zA-Z0-9_\-. ]/g, '_');
    return path.join(base, safeProfile);
}
// Same path as getProfileStorageRoot for any profile, but never prompts —
// null when no storage location is configured. Used by the Claude bridge.
function profileRootNoPrompt(profileName) {
    const configured = vscode.workspace.getConfiguration('efx').get('storageLocation');
    const base = configured && String(configured).trim();
    if (!base || !profileName) return null;
    return path.join(base, String(profileName).replace(/[^a-zA-Z0-9_\-. ]/g, '_'));
}
async function getEfxDir() {
    const root = await getProfileStorageRoot();
    return root ? path.join(root, "Libraries") : null;
}
async function getKineticDir() {
    const root = await getProfileStorageRoot();
    return root ? path.join(root, "Kinetic") : null;
}
// Folder name for a BPM method code. UBAQ codes contain "<company>/<query>" —
// the slash would nest folders. Method/data codes pass through unchanged.
function bpmMethodDirName(bpMethodCode) {
    return String(bpMethodCode || "").replace(/[^a-zA-Z0-9_\-. ]/g, "_");
}
// Reads the metadata header written into pulled .cs files (library/function
// name, or BPM method/directive/type) so a file can be re-identified later.
function parseHeaderFields(filePath) {
    let content;
    try {
        content = fs.readFileSync(filePath, 'utf-8');
    }
    catch {
        return {};
    }
    const fields = {};
    for (const line of content.split(/\r?\n/).slice(0, 12)) {
        const m = line.match(/^\/\/\s*([A-Za-z ]+):\s*(.*)$/);
        if (m) fields[m[1].trim()] = m[2].trim();
    }
    return fields;
}
// Rebuilds the widget host a scratch .cs file belongs to, so a save still
// pushes after the graph panel that opened it has been closed.
function hostFromWidgetMeta(meta) {
    if (!meta) return null;
    if (meta.kind === 'bpm') {
        if (!bpmClientInst) return null;
        return createBpmHost(bpmClientInst, {
            DirectiveID: meta.directiveId,
            Source: meta.source || 'BO',
            BpMethodCode: meta.bpMethodCode,
            Name: meta.name,
            DirectiveType: meta.directiveType,
        });
    }
    if (!client) return null;
    return createEfxHost(client, meta.libraryId, meta.functionId);
}

const baseVersions = require("./baseVersions");
function recordBase(filePath, serverCode) {
    baseVersions.record(profileRootNoPrompt(getActiveProfileName()), filePath, serverCode);
}
function recordBaseFromFile(filePath) {
    try { recordBase(filePath, stripGeneratedHeader(fs.readFileSync(filePath, "utf-8"))); } catch { /* best effort */ }
}

async function pushWidgetCodeFile(filePath, mapping) {
    const host = hostFromWidgetMeta(mapping.widgetMeta);
    if (!host) {
        vscode.window.showWarningMessage('EFx: Configure connection first');
        return { ok: false, message: 'EFx: Configure connection first' };
    }
    const { content } = stripGeneratedHeaderInfo(fs.readFileSync(filePath, 'utf-8'));
    return await vscode.window.withProgress(
        { location: vscode.ProgressLocation.Notification, title: `Pushing widget ${mapping.nodeId}...` },
        async () => {
            try {
                await pushNodeCode(host, mapping.nodeId, content);
                recordBase(filePath, content);
                vscode.window.showInformationMessage(`${host.heading}: widget "${mapping.nodeId}" saved.`);
                if (mapping.widgetMeta.kind === 'efx') {
                    treeProvider.invalidateCache(mapping.widgetMeta.libraryId);
                    clearSearchCache();
                }
                return { ok: true, message: `${host.heading}: widget "${mapping.nodeId}" saved.` };
            } catch (err) {
                vscode.window.showErrorMessage(`Widget push failed: ${err.message}`);
                return { ok: false, message: `Widget push failed: ${err.message}` };
            }
        });
}

// fileMap is in-memory only, so it starts empty on every VS Code restart.
// This recovers an entry for a file pulled in a previous session by reading
// the folder structure (EFx: <Library>/<Function>.cs) or the header comment
// written at pull time (BPM: Method/DirectiveID/Type).
async function resolveMapping(filePath) {
    const normalized = normalizeFsPath(filePath);
    const existing = fileMap.get(normalized);
    if (existing) return existing;
    if (!filePath.endsWith('.cs') || !fs.existsSync(filePath)) return null;
    const fields = parseHeaderFields(filePath);
    // "// Widget Code: <nodeId> (<label>)" marks a scratch file for one widget.
    const widgetCodeId = fields['Widget Code']
        ? String(fields['Widget Code']).split(' (')[0].trim()
        : null;
    if (fields['BPM Directive'] && fields['Method'] && fields['DirectiveID']) {
        if (!bpmClientInst) return null;
        const bpmMethodCode = fields['Method'];
        const directiveId = fields['DirectiveID'];
        // Files pulled before the Source header existed are all method directives.
        const source = bpmClient_1.bpmSourceOf({ Source: fields['Source'] });
        const directiveType = bpmClient_1.directiveTypeFromLabel(source, fields['Type']);
        try {
            const functionDefinition = source === 'DQ' ? null
                : bpmClient_1.definitionFor(source, await bpmClientInst.getBpmMethod(source, bpmMethodCode), directiveId);
            const mapping = { libraryId: '__BPM__', functionId: directiveId, bpmMethodCode, source, directiveId, directiveType, isBpm: true, functionDefinition };
            if (widgetCodeId) {
                mapping.isWidgetCode = true;
                mapping.nodeId = widgetCodeId;
                mapping.widgetMeta = { kind: 'bpm', source, bpMethodCode: bpmMethodCode, directiveId, directiveType, name: fields['BPM Directive'] };
            }
            fileMap.set(normalized, mapping);
            return mapping;
        }
        catch {
            return null;
        }
    }
    if (fields['EFx Function']) {
        if (widgetCodeId) {
            // Header carries "<library>.<function>"; the folders below
            // <profileRoot>/Widgets are only a fallback for a mangled header.
            const dot = String(fields['EFx Function']).indexOf('.');
            const libraryId = dot > 0
                ? String(fields['EFx Function']).slice(0, dot)
                : path.basename(path.dirname(path.dirname(filePath)));
            const functionId = dot > 0
                ? String(fields['EFx Function']).slice(dot + 1)
                : path.basename(path.dirname(filePath));
            const mapping = {
                libraryId, functionId,
                isWidgetCode: true,
                nodeId: widgetCodeId,
                widgetMeta: { kind: 'efx', libraryId, functionId },
            };
            fileMap.set(normalized, mapping);
            return mapping;
        }
        const functionId = path.basename(filePath, '.cs');
        const libraryId = path.basename(path.dirname(filePath));
        // "// Widget: <nodeId>" means the C# lives in a custom-code widget
        // rather than the function's Code column.
        const widgetNodeId = fields['Widget'] ? String(fields['Widget']).split(' (')[0].trim() : null;
        const mapping = { libraryId, functionId, widgetNodeId };
        fileMap.set(normalized, mapping);
        return mapping;
    }
    return null;
}
async function initClient(context) {
    const profileName = getActiveProfileName();
    if (!profileName) {
        return;
    }
    const profile = getProfiles().find(p => p.name === profileName);
    if (!profile) {
        return;
    }
    if (await auth_1.preflight(profile)) {
        return;
    }
    let activeCompany = getActiveCompany();
    if (!profile.companies.includes(activeCompany)) {
        activeCompany = profile.companies[0] || "";
    }
    if (!activeCompany) {
        return;
    }
    // Persist if we had to fall back to first company
    if (activeCompany !== getActiveCompany()) {
        await setActiveCompany(activeCompany);
    }
    client = new epicorClient_1.EpicorClient(auth_1.clientConfig(profile, activeCompany));
    treeProvider.setClient(client);
    bpmClientInst = new bpmClient_1.BpmClient(client);
    bpmTreeProvider.setClient(bpmClientInst);
}
function deactivate() { }
//# sourceMappingURL=extension.js.map