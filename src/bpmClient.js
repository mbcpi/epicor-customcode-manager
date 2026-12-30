"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BpmClient = void 0;
const bigJson = require('./bigJson');

// DirectiveType constants
const DIRECTIVE_TYPE = {
    PRE: 1,
    BASE: 2,
    POST: 3,
};
exports.DIRECTIVE_TYPE = DIRECTIVE_TYPE;

// BpMethod.Source values: BO = method directives, DB = data directives,
// DQ = updatable BAQ directives. DB numbers its types differently.
const BPM_SOURCES = ['BO', 'DB', 'DQ'];
exports.BPM_SOURCES = BPM_SOURCES;
const TYPE_LABELS = {
    BO: { 1: 'Pre', 2: 'Base', 3: 'Post' },
    DQ: { 1: 'Pre', 2: 'Base', 3: 'Post' },
    DB: { 0: 'InTran', 1: 'Standard' },
};

// Source of a directive/method row. The column is nchar, so trim; rows from
// older callers carry no Source at all and are method directives.
function bpmSourceOf(row) {
    const s = String(row?.Source ?? row?.source ?? '').trim().toUpperCase();
    return BPM_SOURCES.includes(s) ? s : 'BO';
}
exports.bpmSourceOf = bpmSourceOf;

function directiveTypeLabel(source, directiveType) {
    return TYPE_LABELS[source || 'BO']?.[directiveType] || `Type${directiveType}`;
}
exports.directiveTypeLabel = directiveTypeLabel;

function directiveTypeFromLabel(source, label) {
    const map = TYPE_LABELS[source || 'BO'] || {};
    for (const [type, l] of Object.entries(map)) {
        if (l === label) return parseInt(type, 10);
    }
    return parseInt(String(label).replace('Type', ''), 10);
}
exports.directiveTypeFromLabel = directiveTypeFromLabel;

// Best guess for a bare method code: UBAQ codes carry "<company>/<query>",
// data directive codes are <System>.<Table>.Update, everything else is BO.
function inferBpmSource(bpMethodCode) {
    const code = String(bpMethodCode || '');
    if (code.includes('/')) return 'DQ';
    if (code.split('.').length === 3) return 'DB';
    return 'BO';
}
exports.inferBpmSource = inferBpmSource;

// XML entity encode/decode for BPM Body XAML
function xmlEncode(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/\t/g, '&#x9;')
        .replace(/\r\n/g, '&#xA;')
        .replace(/\n/g, '&#xA;')
        .replace(/\r/g, '&#xA;');
}

function xmlDecode(str) {
    return str
        .replace(/&#xA;/gi, '\n')
        .replace(/&#xD;/gi, '\r')
        .replace(/&#x9;/gi, '\t')
        .replace(/&quot;/g, '"')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&'); // MUST be last — decoding &amp; first double-decodes "&amp;lt;" into "<"
}
exports.xmlDecode = xmlDecode;
exports.xmlEncode = xmlEncode;

// Extract C# code from BpDirective.Body XAML
// Returns { code, hasCustomCode }
function extractBpmCode(body) {
    if (!body) return { code: '', hasCustomCode: false };
    // The Kinetic BPM designer saves a JSON model instead of XAML.
    const flow = require('./flow');
    if (flow.model(body)) {
        const first = flow.firstCode(body);
        return first ? { code: first.code, hasCustomCode: true } : { code: '', hasCustomCode: false };
    }
    const idx = body.indexOf('CustomCodeAction');
    if (idx < 0) return { code: '', hasCustomCode: false };
    // Find Code=" attribute
    const codeAttr = 'Code="';
    const codeStart = body.indexOf(codeAttr, idx);
    if (codeStart < 0) return { code: '', hasCustomCode: false };
    const valueStart = codeStart + codeAttr.length;
    // Find closing " — must skip XML entities (they never contain raw ")
    let valueEnd = valueStart;
    while (valueEnd < body.length) {
        if (body[valueEnd] === '"') break;
        if (body[valueEnd] === '&') {
            // skip entity
            const semi = body.indexOf(';', valueEnd);
            if (semi < 0) break;
            valueEnd = semi + 1;
            continue;
        }
        valueEnd++;
    }
    const encoded = body.slice(valueStart, valueEnd);
    return { code: xmlDecode(encoded), hasCustomCode: true };
}
exports.extractBpmCode = extractBpmCode;

// Replace C# code in BpDirective.Body XAML (raw string, no parse/stringify)
function replaceBpmCode(body, newCode) {
    const flow = require('./flow');
    if (flow.model(body)) {
        const first = flow.firstCode(body);
        if (!first) throw new Error('No custom-code step in this directive');
        return flow.setNodeCode(body, first.id, newCode);
    }
    const idx = body.indexOf('CustomCodeAction');
    if (idx < 0) throw new Error('No CustomCodeAction found in directive body');
    const codeAttr = 'Code="';
    const codeStart = body.indexOf(codeAttr, idx);
    if (codeStart < 0) throw new Error('No Code= attribute found in CustomCodeAction');
    const valueStart = codeStart + codeAttr.length;
    let valueEnd = valueStart;
    while (valueEnd < body.length) {
        if (body[valueEnd] === '"') break;
        if (body[valueEnd] === '&') {
            const semi = body.indexOf(';', valueEnd);
            if (semi < 0) break;
            valueEnd = semi + 1;
            continue;
        }
        valueEnd++;
    }
    return body.slice(0, valueStart) + xmlEncode(newCode) + body.slice(valueEnd);
}
exports.replaceBpmCode = replaceBpmCode;

// Pretty-print a BPM Body XAML string for line-based diffing: one element per
// line. Purely cosmetic — attributes and content are preserved exactly as
// stored (encoded code inside attributes contains no raw "><", so it never
// gets split). Shared by the compare panel and any future XAML views.
function formatBpmBodyXaml(body) {
    if (!body) return '';
    return String(body).replace(/></g, '>\n<');
}
exports.formatBpmBodyXaml = formatBpmBodyXaml;

// The "returnObj" object of a raw REST response, as a raw string. Unlike a
// greedy regex this stops at the matching brace, so trailing "parameters"
// (GetRowsEx's morePages) don't get swept in.
function extractReturnObjRaw(raw) {
    const key = raw.indexOf('"returnObj"');
    if (key < 0) return null;
    const start = raw.indexOf('{', key);
    if (start < 0) return null;
    let depth = 0, inStr = false, esc = false;
    for (let i = start; i < raw.length; i++) {
        const ch = raw[i];
        if (inStr) {
            if (esc) esc = false;
            else if (ch === '\\') esc = true;
            else if (ch === '"') inStr = false;
            continue;
        }
        if (ch === '"') inStr = true;
        else if (ch === '{') depth++;
        else if (ch === '}' && --depth === 0) return raw.slice(start, i + 1);
    }
    return null;
}
exports.extractReturnObjRaw = extractReturnObjRaw;

class BpmClient {
    constructor(epicorClient) {
        // Reuse the EpicorClient's transport — just need a different URL builder
        this._client = epicorClient;
    }

    getBpmUrl(method) {
        const base = this._client.config.serverUrl.replace(/\/$/, '');
        return `${base}/api/v2/odata/${this._client.config.company}/Ice.BO.BpMethodSvc/${method}`;
    }

    async request(url, body) {
        return this._client.request(url, body);
    }

    async requestRaw(url, bodyStr) {
        return this._client.requestRaw(url, bodyStr);
    }

    // ── Get all services that have BPMs ──
    async getBpmServices() {
        const result = await this.request(this.getBpmUrl('GetBpmDirectiveServicesTS'), {});
        return result.returnObj?.BpDirectiveService || [];
    }

    // ── Get methods for a service (with directive presence flags) ──
    async getBpmMethodsByService(systemCode, serviceKind, serviceName, source = 'BO') {
        // Use GetRowsEx with a where clause on the method
        const result = await this.request(this.getBpmUrl('GetRowsEx'), {
            source,
            whereClauseBpMethod: `SystemCode = '${systemCode}' and ObjectNS = '${serviceKind}' and BusinessObject = '${serviceName}'`,
            whereClauseBpDirective: '',
            pageSize: 500,
            absolutePage: 1,
        });
        const ts = result.returnObj;
        return {
            methods: ts?.BpMethod || [],
            directives: ts?.BpDirective || [],
        };
    }

    // ── Get full tableset for one method ──
    // GetByIDBpMethod answers "Record not found" for some methods GetRowsEx
    // does list (seen on updatable-BAQ codes like Ice.CPI01/<query>.Update),
    // so fall back to GetRowsEx filtered to the one method.
    async getBpmMethod(source, bpMethodCode) {
        try {
            const result = await this.request(this.getBpmUrl('GetByIDBpMethod'), {
                source,
                bpMethodCode,
            });
            return result.returnObj;
        } catch (err) {
            if (!/record not found/i.test(err.message)) throw err;
            const result = await this.request(this.getBpmUrl('GetRowsEx'), this._oneMethodQuery(source, bpMethodCode));
            const ts = result.returnObj;
            if (!ts || !(ts.BpMethod || []).length) throw err;
            return ts;
        }
    }

    // ── Get full tableset raw (preserves SysRevID int64) ──
    async getBpmMethodRaw(source, bpMethodCode) {
        try {
            const raw = await this.requestRaw(
                this.getBpmUrl('GetByIDBpMethod'),
                JSON.stringify({ source, bpMethodCode })
            );
            const match = raw.match(/"returnObj"\s*:\s*(\{.*\})\s*\}$/s);
            return match ? match[1] : raw;
        } catch (err) {
            if (!/record not found/i.test(err.message)) throw err;
            const raw = await this.requestRaw(this.getBpmUrl('GetRowsEx'), JSON.stringify(this._oneMethodQuery(source, bpMethodCode)));
            const ts = extractReturnObjRaw(raw);
            if (!ts || !/"BpMethod":\[\s*\{/.test(ts)) throw err;
            return ts;
        }
    }

    _oneMethodQuery(source, bpMethodCode) {
        const code = String(bpMethodCode).replace(/'/g, "''");
        return {
            source,
            whereClauseBpMethod: `BpMethodCode = '${code}'`,
            whereClauseBpDirective: `BpMethodCode = '${code}'`,
            pageSize: 0,
            absolutePage: 0,
        };
    }

    // ── Update directives using raw JSON (preserves SysRevID int64) ──
    async updateBpmRaw(rawTableset) {
        const body = `{"ds":${rawTableset}}`;
        const rawResult = await this.requestRaw(this.getBpmUrl('Update'), body);
        try {
            return JSON.parse(rawResult);
        } catch {
            return {};
        }
    }
    // ── All methods + directives for one source in a single call ──
    // Used for data directives (source 'DB') and UBAQ directives (source 'DQ'),
    // which aren't listed by GetBpmDirectiveServicesTS the way method directives are.
    async getBpmRowsBySource(source) {
        const result = await this.request(this.getBpmUrl('GetRowsEx'), {
            source,
            whereClauseBpMethod: '',
            whereClauseBpDirective: '',
            pageSize: 0,
            absolutePage: 0,
        });
        const ts = result.returnObj;
        return { methods: ts?.BpMethod || [], directives: ts?.BpDirective || [] };
    }

    // ── One directive as the Kinetic designer's JSON model ──
    // The server converts the stored Body (classic XAML or Version-3 JSON) into
    // the same JSON shape, so two environments stored in different formats
    // become comparable. Returns the parsed object (or null).
    async getKineticDirective(directiveId) {
        const res = await this._client.requestGet(
            this.getBpmUrl('GetKineticDirective') + '?directiveId=' + encodeURIComponent(directiveId));
        const v = res?.returnObj ?? res;
        if (typeof v === 'string') { try { return JSON.parse(v); } catch { return null; } }
        return v && typeof v === 'object' ? v : null;
    }

    // The method tableset with SysRevIDs kept exact, for saving back.
    async getExact(source, bpMethodCode) {
        const v = bigJson.parse(await this.getBpmMethodRaw(source, bpMethodCode));
        return v.returnObj || v;
    }

    // Save a tableset. Returns Epicor's errors ([] = saved).
    async update(tableset) {
        const res = await this.updateBpmRaw(bigJson.stringify(tableset));
        return (res?.returnObj?.BpMessageSvc || []).filter(m => m.Severity > 1).map(m => m.Message);
    }

    // Replace one directive's Body. makeBody gets the current one. Epicor wants
    // the original row followed by its changed copy.
    async saveBody(source, bpMethodCode, directiveId, makeBody) {
        const ts = await this.getExact(source, bpMethodCode);
        const i = (ts.BpDirective || []).findIndex(d => String(d.DirectiveID).toLowerCase() === String(directiveId).toLowerCase());
        if (i < 0) throw new Error(`Directive ${directiveId} not found on ${bpMethodCode}`);
        const row = ts.BpDirective[i];
        ts.BpDirective.splice(i + 1, 0, { ...row, Body: makeBody(String(row.Body || '')), RowMod: 'U' });
        const errors = await this.update(ts);
        if (errors.length) throw new Error(errors.join('; '));
    }

    // A blank directive added to the method's tableset (RowMod "A").
    async getNewDirective(tableset, source, bpMethodCode, directiveType) {
        const raw = await this.requestRaw(this.getBpmUrl('GetNewBpDirectiveEx'),
            bigJson.stringify({ ds: tableset, source, bpMethodCode, directiveType }));
        return bigJson.parse(raw)?.parameters?.ds || null;
    }

    async getDirectiveGroups(sources = '') {
        const res = await this.request(this.getBpmUrl('GetDirectiveGroups'), { sources });
        return (res?.returnObj || []).filter(g => typeof g === 'string' && g.trim());
    }

    // Compile-check without saving. Epicor answers null for clean code, so an
    // empty list means it passed and a missing answer is an error.
    async checkSnippet(code, definition, isCondition = false) {
        const res = await this.request(this.getBpmUrl('ValidateCustomCode'), {
            codeSnippetWithScope: JSON.stringify({ Code: code, IsCondition: isCondition }),
            functionDefinition: JSON.stringify(definition),
            isAsync: false,
        });
        const box = res && typeof res === 'object' ? [res.returnObj, res.parameters].find(o => o && 'diagnostics' in o) : null;
        if (!box) throw new Error('ValidateCustomCode gave no answer');
        // Function spans count from 0, directive spans from 1.
        const shift = definition.FunctionKind === 3 ? 1 : 0;
        return (box.diagnostics || []).map(d => {
            const at = d.Span && d.Span.start;
            return {
                severity: d.Severity === 0 || d.Severity === 1 ? 'warning' : 'error',
                message: [d.Code, d.Message].filter(Boolean).join(': '),
                line: at && at.line != null ? Math.max(1, at.line + shift) : d.Line ?? null,
                column: at && at.column != null ? at.column + 1 : null,
            };
        });
    }

    // ── Validate custom code (syntax check without saving) ──
    async validateCustomCode(code, functionDefinition) {
        const codeSnippetWithScope = JSON.stringify({ Code: code, IsCondition: false });
        const result = await this.request(this.getBpmUrl('ValidateCustomCode'), {
            codeSnippetWithScope,
            functionDefinition: JSON.stringify(functionDefinition),
            isAsync: false,
        });
        return result.returnObj?.diagnostics || null;
    }
}
exports.BpmClient = BpmClient;

// ── Build functionDefinition from BpMethod + BpArgument tableset ──
// Matches exactly what the Kinetic BPM designer sends to ValidateCustomCode.
function buildFunctionDefinition(method, args) {
    const sc = method.SystemCode || 'Erp';
    const productCode = sc.charAt(0).toUpperCase() + sc.slice(1).toLowerCase();
    const directionMap = { 'INPUT': 0, 'OUTPUT': 1, 'INPUT-OUTPUT': 2 };
    return {
        FunctionKind: 0,
        Target: {
            kind: 0,
            id: method.BpMethodCode,
            alias: method.BpMethodCode,
            productCode: { value: productCode },
            name: method.BusinessObject,
            method: method.Name,
            hasRootTransaction: method.HasRootTransaction,
        },
        SupportsAdvancedFeatures: true,
        SupportsDbAccessInCode: 0,
        DebugMode: method.DebugMode || false,
        Arguments: (args || []).map(a => ({
            Name: a.BpArgumentName,
            Type: a.TypeInfo,
            TypeName: a.Type,
            Direction: directionMap[a.Direction] ?? 2,
            Kind: directionMap[a.Direction] ?? 2,
        })),
        LocalVariables: [],
        CustomReferences: [
            { Name: 'Assemblies', IsStandard: false, IsEditable: true, References: {} },
            { Name: 'Externals', IsStandard: false, IsEditable: true, References: {} },
            { Name: 'Standard', IsStandard: true, IsEditable: true, References: {} },
        ],
        CustomUsings: '',
    };
}
exports.buildFunctionDefinition = buildFunctionDefinition;

// The same for a data directive: its table's changed rows instead of a method's
// arguments. Null when Epicor didn't send the table's columns.
function buildDataDefinition(bpMethodCode, directiveId, method, args) {
    const [product, table] = String(bpMethodCode).split('.');
    const list = (args || []).filter(a => a.TypeInfo)
        .map(a => ({ Name: a.BpArgumentName, Type: a.TypeInfo, TypeName: '@EFTABLE@', Direction: 2, Kind: 3 }));
    if (!table || !list.length) return null;
    return {
        FunctionKind: 2,
        Target: {
            kind: 1, id: bpMethodCode, alias: `${product.toUpperCase()}.${table}`,
            productCode: { value: product }, name: table, method: '', hasRootTransaction: false,
        },
        SupportsAdvancedFeatures: true,
        SupportsDbAccessInCode: 0,
        DebugMode: (method && method.DebugMode) || false,
        Arguments: list,
        LocalVariables: [],
        CustomReferences: [],
        EfxLibrary: null,
        EfxCurrentFunctionId: directiveId,
    };
}
exports.buildDataDefinition = buildDataDefinition;

// What ValidateCustomCode needs for a directive, or null when it can't check it
// (updatable BAQ directives, or a method Epicor didn't describe).
function definitionFor(source, tableset, directiveId) {
    const method = tableset?.BpMethod?.[0];
    if (!method) return null;
    const args = tableset.BpArgument || [];
    if (source === 'BO') return buildFunctionDefinition(method, args);
    if (source === 'DB') return buildDataDefinition(method.BpMethodCode, directiveId, method, args);
    return null;
}
exports.definitionFor = definitionFor;

// Body of a directive with one custom-code widget, as Kinetic's designer saves
// it. stepId is any GUID.
function customCodeBody(stepId, code) {
    return `<DirectiveDefinition2 xmlns="clr-namespace:Ice.Lib.Bpm.Model;assembly=Ice.Lib.Bpm.Shared" xmlns:icbb="clr-namespace:Ice.Contracts.BO.BpMethod;assembly=Ice.Contracts.BO.BpMethod" xmlns:ilbma="clr-namespace:Ice.Lib.Bpm.Model.Actions;assembly=Ice.Lib.Bpm.Shared" xmlns:scg="clr-namespace:System.Collections.Generic;assembly=System.Private.CoreLib" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml" AdditionalUsings="{x:Null}" Version="3"><DirectiveDefinition2.AdditionalReferences><scg:List x:TypeArguments="icbb:ReferencesGroup" Capacity="0" /></DirectiveDefinition2.AdditionalReferences><DirectiveDefinition2.Nodes><x:Reference>__ReferenceID0</x:Reference></DirectiveDefinition2.Nodes><DirectiveDefinition2.StartNode><DirectiveStep Next="{x:Null}" x:Name="__ReferenceID0" DisplayName="Execute Custom Code 0" Id="${xmlEncode(stepId)}"><DirectiveStep.Action><ilbma:CustomCodeAction PrimaryTable="{x:Null}" Code="${xmlEncode(code)}" ExecutionRule="OnceForAllMatching" Id="0" IsAsync="False" RecordMode="Nothing" TerminateOnError="False" ValidationState="Valid" /></DirectiveStep.Action><DirectiveStep.VisualProperties><VisualPropertiesStorage><x:Double x:Key="ElementX">230</x:Double><x:Double x:Key="ElementY">76</x:Double><TextNote Text="{x:Null}" x:Key="Note" Background="Yellow" IsExpanded="False" X="0" Y="0" /></VisualPropertiesStorage></DirectiveStep.VisualProperties></DirectiveStep></DirectiveDefinition2.StartNode><DirectiveDefinition2.Variables><scg:List x:TypeArguments="DirectiveVariable2" Capacity="0" /></DirectiveDefinition2.Variables><DirectiveDefinition2.VisualProperties><VisualPropertiesStorage><x:Int32 x:Key="Ice.UI.Bpm.Designer.Plugins.CustomCodeActionViewModelInstanceCounter">1</x:Int32><x:Boolean x:Key="ExtensionTablesAllowed">False</x:Boolean><x:Double x:Key="ElementX">10</x:Double><x:Double x:Key="ElementY">10</x:Double><TextNote Text="{x:Null}" x:Key="Note" Background="Yellow" IsExpanded="False" X="0" Y="0" /><LinkProperties x:Key="ExitLink" DestinationConnectorId="7" SourceConnectorId="10"><LinkProperties.Points><Point>130,55</Point><Point>230,121</Point></LinkProperties.Points></LinkProperties></VisualPropertiesStorage></DirectiveDefinition2.VisualProperties></DirectiveDefinition2>`;
}
exports.customCodeBody = customCodeBody;

// "In-Tran" -> 0. Undefined for a type the source hasn't got.
function typeFromName(source, label) {
    const want = String(label || '').replace(/[^a-z0-9]/gi, '').toLowerCase();
    const hit = Object.entries(TYPE_LABELS[source] || {}).find(([, l]) => l.toLowerCase() === want);
    return hit ? Number(hit[0]) : undefined;
}
exports.typeFromName = typeFromName;
