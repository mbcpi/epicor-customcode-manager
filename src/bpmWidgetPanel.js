"use strict";

// BPM host for the generic widget panel: reads and writes the widget XAML held
// in BpDirective.Body.

const { openWidgetPanel } = require('./widgetPanel');
const { bpmSourceOf, directiveTypeLabel } = require('./bpmClient');

function typeLabelOf(directiveType, source = 'BO') {
    return directiveTypeLabel(source, directiveType);
}

// `directive` needs DirectiveID, BpMethodCode, Name and DirectiveType. Body is
// optional — without it (e.g. rehydrating from a pulled file) it's fetched.
function createBpmHost(bpmClient, directive) {
    const source = bpmSourceOf(directive);
    const typeLabel = typeLabelOf(directive.DirectiveType, source);
    let cached = directive.Body || null;

    return {
        key: `bpm:${directive.DirectiveID}`,
        title: `BPM: ${typeLabel} ${directive.Name || directive.DirectiveID}`,
        heading: directive.Name || directive.DirectiveID,
        badge: typeLabel,
        meta: {
            kind: 'bpm',
            source,
            bpMethodCode: directive.BpMethodCode,
            directiveId: directive.DirectiveID,
            directiveType: directive.DirectiveType,
            name: directive.Name || directive.DirectiveID,
        },

        async loadXaml() {
            if (cached) return cached;
            const ts = await bpmClient.getBpmMethod(source, directive.BpMethodCode);
            const row = (ts?.BpDirective || []).find(d => d.DirectiveID === directive.DirectiveID);
            if (!row) throw new Error(`Directive ${directive.DirectiveID} not found on ${directive.BpMethodCode}`);
            cached = row.Body;
            return cached;
        },

        async saveXaml(newXaml) {
            await bpmClient.saveBody(source, directive.BpMethodCode, directive.DirectiveID, () => newXaml);
            cached = newXaml;
            // Keep the tree's cached row in sync so reopening shows fresh data.
            directive.Body = newXaml;
        },
    };
}

function openBpmWidgetPanel(context, bpmClient, directive) {
    return openWidgetPanel(context, createBpmHost(bpmClient, directive));
}

module.exports = { openBpmWidgetPanel, createBpmHost, typeLabelOf };
