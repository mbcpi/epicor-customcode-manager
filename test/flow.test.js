"use strict";
const test = require("node:test");
const assert = require("node:assert");
const flow = require("../src/flow");
const bigJson = require("../src/bigJson");
const bpm = require("../src/bpmClient");
const perms = require("../src/permissions");
const { nextRevision } = require("../src/layerContent");

// What the Kinetic BPM designer saves: Json.NET, "$type" first, number-like keys.
const kinetic = '{"$type":"Ice.Directive, Ice","Version":3,"Nodes":{"$type":"L","$values":[{"$type":"Ice.DirectiveStep, Ice","Id":2,"DisplayName":"Go","Action":{"$type":"Ice.CustomCodeAction, Ice","Code":"a();\\r\\nb();"}},{"$type":"Ice.DirectiveCondition, Ice","Id":1,"DisplayName":"","Condition":{"$type":"Ice.ConditionBlock, Ice","Items":{"$type":"L","$values":[{"Operator":"None","Condition":{"$type":"Ice.FieldCondition, Ice","CompareValue":"1.50","CaseSensitive":false}},{"Operator":"And","Condition":{"$type":"Ice.CustomCodeCondition, Ice","Code":"x > 1"}}]}}}]},"Links":{"$type":"K","StartNodeId":1,"TrueNodes":{"$type":"D","1":2},"FalseNodes":{"$type":"D"},"NextNodes":{"$type":"D","2":null}}}';
const xaml = '<DirectiveDefinition2 xmlns="d" xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"><DirectiveDefinition2.StartNode><DirectiveCondition x:Name="c1" False="{x:Null}"><DirectiveCondition.Condition><ConditionBlock><ConditionBlock.Items><ConditionBlockItem Operator="None"><ConditionBlockItem.Condition><FieldCondition Operator="EqualsTo"><FieldCondition.Expression><ExpressionDefinition Text="&quot;A&quot;" /></FieldCondition.Expression><FieldCondition.Field><ColumnInfo TableName="ttPart" ColumnName="PartNum" /></FieldCondition.Field></FieldCondition></ConditionBlockItem.Condition></ConditionBlockItem></ConditionBlock.Items></ConditionBlock></DirectiveCondition.Condition><DirectiveCondition.True><DirectiveStep x:Name="s1"><DirectiveStep.Action><CustomCodeAction Code="a();&#xA;b(1 &lt; 2);" /></DirectiveStep.Action><DirectiveStep.Next><DirectiveStep x:Name="s2"><DirectiveStep.Action><RaiseExceptionAction><x:String>No</x:String></RaiseExceptionAction></DirectiveStep.Action></DirectiveStep></DirectiveStep.Next></DirectiveStep></DirectiveCondition.True></DirectiveCondition></DirectiveDefinition2.StartNode></DirectiveDefinition2>';

test("Kinetic JSON directives: read, change only the code, keep every other byte", () => {
    const s = flow.summarize(kinetic);
    assert.deepStrictEqual(s.codeNodes.map(n => [n.id, n.code]), [["1-c2", "x > 1"], ["2", "a();\nb();"]]);
    assert.deepStrictEqual(bpm.extractBpmCode(kinetic), { code: "a();\nb();", hasCustomCode: true });
    const out = bpm.replaceBpmCode(kinetic, 'say("hi");\nb();');
    assert.strictEqual(out, kinetic.replace("a();\\r\\nb();", 'say(\\"hi\\");\\r\\nb();'));
    assert.strictEqual(flow.setNodeCode(kinetic, "1-c2", "x > 2"), kinetic.replace("x > 1", "x > 2"));
    assert.throws(() => flow.setNodeCode(kinetic, "9", "x"), /not found/);
    assert.throws(() => flow.setNodeCode(kinetic, "1-c1", "x"), /no custom code/);
});

test("edit_flow changes the listed settings and nothing else", () => {
    const f = flow.editable(kinetic);
    const cond = f.find(n => n.node === "1");
    const key = cond.fields.find(x => x.label === "CompareValue").key;
    assert.strictEqual(flow.applyEdits(kinetic, [{ node: "1", key, value: "2" }]), kinetic.replace('"1.50"', '"2"'));
    const join = cond.fields.find(x => x.label === "Operator");
    assert.strictEqual(join.type, "choice:And|Or");
    assert.throws(() => flow.applyEdits(kinetic, [{ node: "1", key: join.key, value: "Nor" }]), /valid/);
    assert.throws(() => flow.applyEdits(kinetic, [{ node: "1", key, value: "1.50" }]), /already/);
    assert.throws(() => flow.applyEdits(kinetic, [{ node: "2", key: "Action/Code", value: "x" }]), /No setting/);
    assert.ok(!JSON.stringify(f).includes("a();"), "custom code isn't a setting");

    const x = flow.editable(xaml);
    const get = (n, l) => x.find(y => y.node === n).fields.find(y => y.label === l);
    const out = flow.applyEdits(xaml, [
        { node: "c1", key: get("c1", "Expression").key, value: '"B" & "<C>"' },
        { node: "c1", key: get("c1", "Column").key, value: "TypeCode" },
        { node: "s2", key: get("s2", "Text 1").key, value: "Stop\nnow" },
    ]);
    const s = flow.summarize(out);
    assert.match(s.text, /ttPart\.TypeCode EqualsTo "B" & "<C>"/);
    assert.match(s.text, /Stop\nnow/);
    assert.strictEqual(s.codeNodes[0].code, "a();\nb(1 < 2);", "line breaks in code survive the save");
    assert.throws(() => flow.applyEdits(xaml, []), /No edits/);
    assert.strictEqual(flow.editable("not a flow"), null);
});

test("the body for a new directive reads back as one code widget", () => {
    const code = 'if (a < b && c != "x")\n{\n\tgo();\n}';
    const s = flow.summarize(bpm.customCodeBody("1935197e", code));
    assert.ok(s.onlyCustomCode);
    assert.strictEqual(s.codeNodes[0].code, code);
    assert.strictEqual(bpm.typeFromName("DB", "In-Tran"), 0);
    assert.strictEqual(bpm.typeFromName("DB", "Post"), undefined);
    assert.strictEqual(bpm.typeFromName("BO", "post"), 3);
});

test("64-bit integers survive, strings that look like them stay strings", () => {
    const t = '{"a":9007199254740993123,"b":"9007199254740993123","c":-1.5e3,"d":[12345678901234567,1],"e":"q\\"1234567890123456789"}';
    assert.strictEqual(bigJson.stringify(bigJson.parse(t)), t.replace("-1.5e3", "-1500"));
});

test("old access levels become the same switches", () => {
    const of = claudeAccess => perms.permissionsOf({ claudeAccess });
    assert.ok(Object.values(of(undefined)).every(v => v === "disallow"));
    assert.deepStrictEqual([of("read").read, of("read").push, of("read").baq], ["allow", "disallow", "allow"]);
    assert.deepStrictEqual([of("write").push, of("write").promote, of("write").publish, of("write").overwrite], ["allow", "disallow", "disallow", "ask"]);
    assert.strictEqual(of("risky").promote, "ask");
    for (const l of ["off", "read", "write", "risky"]) assert.strictEqual(perms.legacyLevel(of(l)), l);
    assert.strictEqual(perms.permissionsOf({ claudeAccess: "risky", permissions: { read: "allow", push: "sure" } }).push, "disallow");
});

test("next layer revision", () => {
    const names = ["V07_2272_20260511_EA", "V09_2272_20260601_MB", "V20_9_20260101_X"];
    assert.strictEqual(nextRevision(names[0], names, "20261230"), "V10_2272_20261230_EA");
    assert.strictEqual(nextRevision("PUBLISH", names, "20261230"), null);
});
