import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCommand } from "./commands.mjs";

test("晾干保留扩展列，拒绝超长表和无效状态", () => {
    const table = Array.from({ length: 18 }, (_, i) => ({
        简称: "心" + String(i).padStart(7, "0"),
        心境: "梦".repeat(48) + String(i).padStart(2, "0"),
        面向: "亮面",
        区域: i < 12 ? "潮汐池" : "成长圈",
        状态: "正常",
    }));
    const command = loadCommand("dry");
    const dry = () => command({}, "甲", (_, k) => (k === "心境表" ? structuredClone(table) : ""));
    assert.equal(dry().text, "进行晾干\n没有需要晾干的潮汐池心境");
    assert.deepEqual(dry().effects, []);
    table[0].状态 = "湿格";
    table[0].备注 = "保留";
    assert.equal(dry().effects[0].value[0].备注, "保留");
    table[0].状态 = "沉底";
    table[0].备注 += "梦".repeat(2048 - JSON.stringify(table).length);
    assert.throws(dry, /2049.*缩减 1/);
    table[0].备注 = "梦".repeat(150);
    assert.throws(dry, /2048/);
    table[0].状态 = "未知";
    assert.throws(dry, /第1行/);
    table[0].状态 = "正常";
    table[12].状态 = "*湿格";
    assert.throws(dry, /第13行/);
    table[12].状态 = "沉底";
    assert.throws(dry, /第13行/);
});

test("晾干仅汇总两类心境的实际变化，分阶段不重复计数", () => {
    const rows = ["*湿格", "沉底", "沉底", "正常", "湿格"].map((状态, i) => ({
        简称: "格" + i,
        心境: "心境" + i,
        区域: i === 4 ? "成长圈" : "潮汐池",
        面向: "亮面",
        状态,
    }));
    const dry = loadCommand("dry");
    const run = (phase) =>
        dry({ phase }, "甲", (_, key) => {
            assert.equal(key, "心境表");
            return structuredClone(rows);
        });
    const { effects } = run("all");
    assert.equal(effects.length, 1);
    assert.equal(effects[0].path, "心境表");
    assert.deepEqual(
        effects[0].value.map((r) => r.状态),
        ["正常", "*湿格", "*湿格", "正常", "湿格"],
    );
    assert.equal(run("all").text, "进行晾干\n2 个心境变为【*湿格】，1 个心境变为【正常】");
    assert.equal(run("wet").text, "进行晾干\n0 个心境变为【*湿格】，1 个心境变为【正常】");
    assert.equal(run("sunk").text, "进行晾干\n2 个心境变为【*湿格】，0 个心境变为【正常】");
});
