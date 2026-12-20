import config from "../rulescript/wind/echois.json" with { type: "json" };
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
    assert.equal(run("心境0").text, "进行风干\n【格0】变为【正常】");
    assert.throws(() => run("格2"), /湿格/);
});

test(".wind 只为心境参数启用角色属性名补全", () => {
    const args = config.fields.cmdArgs.filter((arg) => arg.completion);
    assert.deepEqual(
        args.map((arg) => arg.name),
        ["mood"],
    );
    for (const arg of args) assert.deepEqual(arg.completion, { source: "characterAttribute" });
});
