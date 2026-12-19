import { test } from "node:test";
import assert from "node:assert/strict";
import { game } from "./game.mjs";

test("大失败只结算一次指定额外湿格，重判只计算展示", () => {
    const { execute } = game();
    const out = execute("tide", { mood1: "心0", wetOnFailure: "w心1" }, [1]);
    assert.equal(out.judge(out.result).badge, "大失败");
    assert.equal(out.judge(6).badge, "大成功");
    assert.deepEqual(
        out.effects[0].value.filter((r) => r.状态 === "湿格").map((r) => r.简称),
        ["心0", "心1"],
    );
    assert.throws(() => execute("tide", { mood1: "心1" }), /正常心境/);
});

test("硬撑、援助骰和随机额外湿格", () => {
    const { execute } = game();
    assert.throws(() => execute("tide", { modifier: "m2" }), /硬撑/);
    const out = execute("tide", {}, [2, 3]);
    assert.equal(out.result, 1);
    assert.equal(out.effects[0].value[2].状态, "湿格");
    const roll = execute("tide", { mood1: "心1", modifier: "m2" }, [2, 5, 3]);
    assert.equal(roll.result, 5);
    assert.equal(roll.skillValue, 3);
});
