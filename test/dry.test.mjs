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
});
