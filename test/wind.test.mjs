import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCommand } from "./commands.mjs";

test("风干只恢复选中的湿格，拒绝沉底心境", () => {
    const wind = loadCommand("wind");
    const rows = ["湿格", "湿格", "沉底"].map((状态, i) => ({
        简称: "格" + i,
        心境: "心境" + i,
        面向: "亮面",
        区域: "潮汐池",
        状态,
    }));
    const run = (mood) =>
        wind({ mood }, "甲", (_, field) => (field === "心境表" ? structuredClone(rows) : ""));
    assert.deepEqual(
        run("格0").effects[0].value.map((r) => r.状态),
        ["正常", "湿格", "沉底"],
    );
    assert.throws(() => run("格2"), /湿格/);
});
