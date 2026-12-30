"use strict";
// Enough of the vscode module to activate the real extension in node. Anything
// it doesn't know answers with a harmless stub.
const fs = require("fs");
const path = require("path");
const Module = require("module");

function install(settings, secrets, storage) {
    const asked = [];
    const state = { answer: "Allow", asked, commands: new Map() };
    const disposable = { dispose() {} };
    class EventEmitter { constructor() { this.event = () => disposable; } fire() {} dispose() {} }
    class Uri { static file(p) { return { fsPath: p, path: p, scheme: "file", toString: () => `file://${p}` }; } static parse(p) { return { path: p, toString: () => p }; } static joinPath(u, ...r) { return Uri.file(path.join(u.fsPath, ...r)); } }
    class TreeItem { constructor(label, c) { this.label = label; this.collapsibleState = c; } }
    class Range { constructor(...a) { this.a = a; } }
    class Diagnostic { constructor(range, message, severity) { Object.assign(this, { range, message, severity }); } }
    const onConfig = [];
    const cfg = {
        get: (k, d) => (k in settings ? JSON.parse(JSON.stringify(settings[k])) : d),
        update: async (k, v) => { settings[k] = v; for (const f of onConfig) f({ affectsConfiguration: () => true }); },
        inspect: () => ({}),
    };
    const stub = name => new Proxy(function () {}, {
        get: (_t, k) => (k === Symbol.toPrimitive ? () => name : k === "then" ? undefined : k === "event" ? () => disposable : stub(`${name}.${String(k)}`)),
        apply: () => stub(`${name}()`),
        construct: () => stub(`new ${name}`),
    });
    const show = async (text, opts, ...btns) => {
        const modal = opts && opts.modal;
        asked.push({ text, detail: modal && opts.detail, modal: !!modal });
        return modal ? (btns.includes(state.answer) ? state.answer : undefined) : undefined;
    };
    const real = {
        EventEmitter, Uri, TreeItem, Range, Diagnostic,
        TreeItemCollapsibleState: { None: 0, Collapsed: 1, Expanded: 2 }, DiagnosticSeverity: { Error: 0, Warning: 1, Information: 2, Hint: 3 },
        ConfigurationTarget: { Global: 1 }, ProgressLocation: { Notification: 15 }, ViewColumn: { One: 1, Two: 2 },
        workspace: {
            getConfiguration: () => cfg, textDocuments: [], workspaceFolders: undefined,
            onDidChangeConfiguration: f => { onConfig.push(f); return disposable; }, onDidOpenTextDocument: () => disposable, onDidChangeTextDocument: () => disposable,
            onDidSaveTextDocument: () => disposable, onDidCloseTextDocument: () => disposable,
            fs: { delete: async u => fs.rmSync(u.fsPath) },
        },
        window: {
            showWarningMessage: show, showInformationMessage: async t => { asked.push({ text: t }); }, showErrorMessage: async t => { asked.push({ text: t }); },
            showInputBox: async () => undefined, setStatusBarMessage: () => disposable, withProgress: async (_o, fn) => fn({ report() {} }, { isCancellationRequested: false }),
            registerUriHandler: () => disposable, visibleTextEditors: [], activeTextEditor: undefined,
        },
        commands: { registerCommand: (id, fn) => { state.commands.set(id, fn); return disposable; }, executeCommand: async (id, ...a) => { const f = state.commands.get(id); return f ? f(...a) : undefined; } },
        languages: { createDiagnosticCollection: () => ({ set() {}, delete() {}, clear() {}, dispose() {} }) },
        env: { appName: "test", uriScheme: "vscode" },
        extensions: { getExtension: () => undefined },
    };
    const wrap = (o, name) => new Proxy(o, { get: (t, k) => (k in t ? (t[k] && Object.getPrototypeOf(t[k]) === Object.prototype ? wrap(t[k], `${name}.${String(k)}`) : t[k]) : k === "then" || typeof k === "symbol" ? undefined : stub(`${name}.${String(k)}`)) });
    const vscode = wrap(real, "vscode");
    Module._extensions[".txt"] = (m, f) => { m.exports = fs.readFileSync(f, "utf-8"); }; // as esbuild does
    const load = Module._load;
    Module._load = function (id, ...rest) { return id === "vscode" ? vscode : load.call(this, id, ...rest); };
    const memento = () => { const m = new Map(); return { get: (k, d) => (m.has(k) ? m.get(k) : d), update: async (k, v) => { m.set(k, v); }, keys: () => [...m.keys()], setKeysForSync() {} }; };
    state.context = {
        subscriptions: [], extensionPath: path.join(__dirname, "../.."), extensionUri: Uri.file(path.join(__dirname, "../..")),
        globalStorageUri: Uri.file(storage), globalState: memento(), workspaceState: memento(),
        secrets: { get: async k => secrets[k], store: async (k, v) => { secrets[k] = v; }, delete: async k => { delete secrets[k]; }, onDidChange: () => disposable },
        extension: { id: "cpi.epicor-efx-manager", packageJSON: require("../../package.json") },
    };
    return state;
}
module.exports = { install };
