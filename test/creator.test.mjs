import { test } from "node:test";
import assert from "node:assert/strict";
import { initial, evaluate, payload, draw, restoreDraft } from "../character-template/src/model.ts";
import { decodeMoodTable, moodTableError } from "../packages/core/mood.ts";
import preset from "../data/character_preset.json" with { type: "json" };
import presets from "../data/mood_presets.json" with { type: "json" };
import { commands } from "./commands.mjs";

function draft() {
    const d = initial(preset);
    d.name = "甲";
    d.pool.forEach((s, i) =>
        Object.assign(s, { alias: "糖" + i, text: "橘子糖" + i, aspect: i % 2 ? "暗" : "亮" }),
    );
    return d;
}
const build = (d) => payload(preset, d, evaluate(preset, d));

test("五列按简称索引，草稿恢复后保留面向和渗透资格", () => {
    const d = draft();
    d.pool[0].moodState = 3;
    d.pool[1].moodState = 2;
    d.growth[1].alias = "糖0";
    const card = build(restoreDraft(preset, d));
    assert.deepEqual(Object.keys(card.attributes), ["锚点状态"]);
    const rows = card.scope.心境表;
    assert.equal(rows.length, 13);
    assert.deepEqual(Object.keys(rows[0]), ["简称", "心境", "区域", "面向", "状态"]);
    assert.deepEqual(Object.values(rows[0]), ["糖0", "橘子糖0", "潮汐池", "亮面", "湿格"]);
    assert.equal(card.scope.渗透豁免, "糖0");
    assert.equal(rows[1].状态, "沉底");
    assert.equal(rows[1].面向, "暗面");
    assert.deepEqual(Object.values(rows[12]), ["糖02", "", "成长圈", "亮面", "正常"]);
    assert.equal(decodeMoodTable(rows, card.scope.渗透豁免)[0].state, 3);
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
    assert.equal(decodeMoodTable(rows, "").length, 12);
});
test("预设和草稿共用 50 字校验，超限不截断", () => {
    const d = draft();
    d.pool = draw(preset, "pool", false, presets, []);
    d.pool[0].text = "🌊".repeat(50);
    assert.equal(build(d).scope.心境表[0].心境, d.pool[0].text);
    d.growth[0].text = "梦".repeat(51);
    assert.throws(() => build(restoreDraft(preset, d)), /成长圈第 1 格.*50/);
});
test("整表按序列化长度校验，保留扩展列，不把无效字段重置成正常", () => {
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
    const dry = () =>
        commands.dry({}, "甲", (_, k) => (k === "心境表" ? structuredClone(table) : ""));
    assert.deepEqual(dry().effects, []);
    table[0].状态 = "湿格";
    table[0].备注 = "保留";
    assert.equal(dry().effects[0].value[0].备注, "保留");
    table[0].备注 = "梦".repeat(150);
    assert.throws(dry, /2048/);
    table[0].状态 = "未知";
    assert.throws(dry, /第1行/);
    table[0].状态 = "正常";
    table[12].状态 = "沉底";
    assert.throws(dry, /第13行/);
    d.pool.forEach((s, i) => (s.text = '"'.repeat(48) + i));
    assert.throws(() => build(d), /2048/);
});
