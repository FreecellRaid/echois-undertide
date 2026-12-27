import { test } from "node:test";
import assert from "node:assert/strict";
import {
    moodStates,
    initial,
    evaluate,
    payload,
    draw,
    restoreDraft,
} from "../character-template/src/model.ts";
import { decodeMoodTable, moodTableError } from "../packages/core/mood.ts";
import preset from "../data/character_preset.json" with { type: "json" };
import presets from "../data/mood_presets.json" with { type: "json" };

function draft() {
    const d = initial(preset);
    d.name = "甲";
    d.pool.forEach((s, i) =>
        Object.assign(s, { alias: "糖" + i, text: "橘子糖" + i, aspect: i % 2 ? "暗" : "亮" }),
    );
    return d;
}
const build = (d) => payload(preset, d, evaluate(preset, d));

test("建卡不可选择*湿格，恢复草稿时保留已有状态和面向", () => {
    const d = draft();
    assert.deepEqual(
        moodStates.map((option) => option.label),
        ["正常", "湿格", "沉底"],
    );
    d.pool[0].moodState = 3;
    d.pool[1].moodState = 2;
    d.growth[1].alias = "糖0";
    const card = build(restoreDraft(preset, d));
    assert.equal(card.scope.锚点状态, 0);
    const rows = card.scope.心境表;
    assert.equal(rows.length, 13);
    assert.deepEqual(Object.keys(rows[0]), ["简称", "心境", "区域", "面向", "状态"]);
    assert.deepEqual(Object.values(rows[0]), ["糖0", "橘子糖0", "潮汐池", "亮面", "*湿格"]);
    assert.ok(!("渗透豁免" in card.scope));
    assert.equal(rows[1].状态, "沉底");
    assert.equal(rows[1].面向, "暗面");
    assert.deepEqual(Object.values(rows[12]), ["糖02", "", "成长圈", "亮面", "正常"]);
    assert.equal(decodeMoodTable(rows)[0].state, 3);
});
test("无效简称和重名被阻止，自动简称避开参数、行号和手填简称", () => {
    for (const bad of ["12", "m1", "w糖", "a.b", "a b", "__proto__", "糖1", "一二三四五六七八九"]) {
        const d = draft();
        d.pool[0].alias = bad;
        assert.throws(() => build(d), /简称/);
    }
    const d = draft();
    for (const [i, text] of ["123", "糖3", "w糖", "m1"].entries())
        Object.assign(d.pool[i], { text, alias: "" });
    d.pool[4].alias = "糖3";
    const rows = build(d).scope.心境表;
    assert.equal(rows[1].简称, "糖32");
    assert.equal(decodeMoodTable(rows).length, 12);
});
test("预设和草稿共用 50 字校验，超限不截断", () => {
    const d = draft();
    d.pool = draw(preset, "pool", false, presets, []);
    d.pool[0].text = "🌊".repeat(50);
    assert.equal(build(d).scope.心境表[0].心境, d.pool[0].text);
    d.growth[0].text = "梦".repeat(51);
    assert.throws(() => build(restoreDraft(preset, d)), /成长圈第 1 格.*50/);
});
test("整表按序列化长度校验", () => {
    assert.equal(moodTableError(["梦".repeat(2044)]), undefined);
    assert.match(moodTableError(["梦".repeat(2045)]), /2049.*缩减 1/);
    const d = draft();
    [...d.pool, ...d.growth].forEach((s, i) =>
        Object.assign(s, {
            alias: "心" + String(i).padStart(7, "0"),
            text: "梦".repeat(48) + String(i).padStart(2, "0"),
        }),
    );
    const table = build(d).scope.心境表;
    assert.equal(JSON.stringify(table).length, 1927);
    d.pool.forEach((s, i) => (s.text = '"'.repeat(48) + i));
    assert.throws(() => build(d), /2048/);
});

test("每次提交都按最终简称重建心境索引，属性值统一为 0，跳过空槽", () => {
    const d = draft();
    d.pool[0].alias = "";
    d.growth[2].alias = "糖1";
    const first = structuredClone(build(d));
    assert.ok(!("心境索引" in first.scope));
    assert.deepEqual(first.attributes.橘子糖0, { value: 0, category: "心境索引" });
    assert.deepEqual(first.attributes.糖12, { value: 0, category: "心境索引" });
    assert.equal(Object.keys(first.attributes).length, 13);
    assert.deepEqual(first.creatorState, d);
    const edited = restoreDraft(preset, first.creatorState);
    edited.pool[0].alias = "换名";
    edited.growth[2].alias = "";
    const { scope, attributes } = build(edited);
    assert.equal(attributes.换名.value, 0);
    assert.deepEqual(
        Object.keys(attributes),
        scope.心境表.map((row) => row.简称),
    );
});

test("角色变量不会被简称属性遮蔽，锚点状态只写入角色变量", () => {
    const d = draft();
    for (const name of ["版本", "性别", "现实锚点", "锚点状态", "心境表", "怪诞碎片"]) {
        d.pool[0].alias = name;
        assert.throws(() => build(d), /与角色字段/);
    }
    d.pool[0].alias = "";
    d.pool[0].text = "心境表";
    d.growth[0].alias = "姓名";
    assert.throws(() => build(d), /与角色字段/);
    d.growth[0].alias = "";
    d.anchor = "电子表";
    for (const status of [0, 1, 2]) {
        d.anchorStatus = status;
        const { scope, attributes } = build(d);
        assert.equal(scope.锚点状态, status);
        assert.equal(scope.现实锚点, "电子表");
        assert.equal(scope.心境表[0].简称, "心境表2");
        assert.ok(!("锚点状态" in attributes));
    }
});
