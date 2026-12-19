import config from "../rulescript/tide/echois.json" with { type: "json" };
import { test } from "node:test";
import assert from "node:assert/strict";
import { loadCommand } from "./commands.mjs";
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

test(".tide 只为心境参数启用角色属性名补全", () => {
    const args = config.fields.cmdArgs.filter((arg) => arg.completion);
    assert.deepEqual(
        args.map((arg) => arg.name),
        ["mood1", "mood2", "mood3", "wetOnFailure"],
    );
    for (const arg of args) assert.deepEqual(arg.completion, { source: "characterAttribute" });
});

function independent(args, faces, actor = "", read = () => undefined) {
    return loadCommand("tide")(
        args,
        actor,
        read,
        () => ({ result: faces.shift() }),
        (judge, context) => judge({ result: context.initialResult, context }),
    );
}

test("数字检定不读写角色，按原规则处理援助、印记和大失败", () => {
    let reads = 0;
    const run = (args, faces) =>
        independent(args, faces, "非模板角色", () => {
            reads++;
        });
    const out = run({ mood1: "2", modifier: "m1" }, [3, 6, 1]);
    assert.equal(out.dice, "3d6");
    assert.equal(out.result, 6);
    assert.match(out.judge.detail, /使用 2 个心境/);
    assert.deepEqual(out.effects, []);
    const one = run({ mood1: "1" }, [6]);
    assert.equal(one.result, 6);
    const failed = run({ mood1: "3", modifier: "m-2" }, [2]);
    assert.equal(failed.skill, "硬撑");
    assert.equal(failed.result, 1);
    assert.match(failed.judge.detail, /额外湿格/);
    assert.deepEqual(failed.effects, []);
    assert.equal(reads, 0);
});

test("裸指令和 0 硬撑等价，无卡或缺表不丢失结果，只在大失败时读表", () => {
    for (const args of [{}, { mood1: "0" }]) {
        let reads = 0;
        const read = () => {
            reads++;
            return undefined;
        };
        const ok = independent(args, [6], "甲", read);
        assert.equal(ok.result, 5);
        assert.equal(reads, 0);
        const failed = independent(args, [1], "甲", read);
        assert.ok(reads > 0);
        assert.equal(failed.result, 1);
        assert.deepEqual(failed.effects, []);
        assert.match(failed.judge.detail, /手动记录/);
        assert.deepEqual(independent(args, [1]), failed);
        const auto = game().execute("tide", args, [2, 3]);
        assert.equal(auto.effects[0].value[2].状态, "湿格");
        assert.throws(() => independent({ ...args, modifier: "m1" }, []), /硬撑/);
    }
});

test("拒绝超限、重复数量和混用，0 与裸指令都可指定额外湿格", () => {
    for (const mood1 of ["4", "-1", "1.5", "00"])
        assert.throws(() => independent({ mood1 }, []), /数量/);
    for (const mood2 of ["2", "心0", "w心1"])
        assert.throws(() => independent({ mood1: "1", mood2 }, []), /数量/);
    for (const args of [{}, { mood1: "0" }]) {
        const out = game().execute("tide", { ...args, wetOnFailure: "w心1" }, [1]);
        assert.equal(out.effects[0].value[1].状态, "湿格");
    }
});

test("湿格消息按选择顺序使用简称，额外湿格只在大失败时追加一次", () => {
    const args = { mood1: "第2句", mood2: "心0", wetOnFailure: "w心1" };
    const normal = game().execute("tide", args, [4, 2]);
    assert.deepEqual(normal.effects.at(-1), {
        type: "sendMsg",
        value: "【心2】【心0】变为【湿格】",
    });
    const failed = game().execute("tide", args, [1, 1]);
    failed.judge(6);
    assert.deepEqual(
        failed.effects.map((e) => e.type),
        ["setField", "sendMsg"],
    );
    assert.equal(failed.effects[1].value, "【心2】【心0】变为【湿格】，额外湿格【心1】");
});

test("硬撑只提示实际追加的湿格，暗骰不公开提示", () => {
    const { execute } = game();
    assert.deepEqual(execute("tide", {}, [5]).effects, []);
    const out = execute("tide", { isHidden: true }, [1, 3]);
    assert.deepEqual(out.effects.at(-1), {
        type: "sendMsg",
        value: "额外湿格【心2】",
        to: ["self"],
    });
});
