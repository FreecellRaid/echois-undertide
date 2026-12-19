import { test } from "node:test";
import assert from "node:assert/strict";
import { commands } from "./commands.mjs";
import { initial, evaluate, payload } from "../character-template/src/model.ts";
import { createPanel } from "../sandbox-node/src/panel.ts";
import preset from "../data/character_preset.json" with { type: "json" };

function game() {
    const draft = initial(preset);
    draft.name = "甲";
    [...draft.pool, ...draft.growth].forEach((slot, i) => {
        slot.text = "第" + i + "句";
        slot.alias = "心" + i;
        slot.aspect = i % 2 ? "暗" : "亮";
    });
    const result = evaluate(preset, draft);
    assert.deepEqual(result.errors, []);
    const { name, scope, attributes } = payload(preset, draft, result);
    assert.equal(scope.心境表.length, 18);
    const data = { "角色.玩家": [name], 梦的指针: 0 };
    const key = (field) => "角色." + name + "." + field;
    data[key("心境表")] = scope.心境表;
    data[key("渗透豁免")] = scope.渗透豁免;
    assert.deepEqual(Object.keys(attributes), ["锚点状态"]);
    const ei = {
        me: name,
        isGM: false,
        now: { players: [name] },
        read: async (k) => structuredClone(data[k]),
        assign: async (patch) => {
            for (const [k, v] of Object.entries(patch)) {
                const alias = k.split(".")[3];
                if (k.startsWith(key("心境表.")))
                    data[key("心境表")].find((r) => r.简称 === alias).状态 = v;
                else data[k] = v;
            }
        },
        subscribe: () => () => {},
        msg: () => {},
    };
    function execute(command, args = {}, faces = []) {
        const output = commands[command](
            args,
            name,
            (actor, field) => {
                assert.equal(actor, name);
                return structuredClone(data[key(field)]);
            },
            () => ({ result: faces.shift() }),
            (judge, context) => {
                // 模拟宿主在没有脚本闭包的环境重新执行判定。
                const pure = new Function("return (" + judge.toString() + ")")();
                return (result) => pure({ result, context: structuredClone(context) });
            },
        );
        for (const effect of output.effects) {
            assert.equal(effect.type, "setField");
            assert.equal(effect.target, "self");
            assert.ok(JSON.stringify(effect.value).length <= 2048);
            data[key(effect.path)] = structuredClone(effect.value);
        }
        return output;
    }
    return { ei, execute };
}

test("建卡 → 检定 → 渗透 → 晾干 → 风干，成长圈不参与渗透或晾干", async (t) => {
    const { ei, execute } = game();
    const panel = await createPanel(ei);
    t.after(() => panel.dispose());
    const states = async () => (await panel.character()).moods.map((m) => m.state);
    execute("tide", { mood1: "心0", mood2: "第1句", mood3: "心12" }, [2, 3, 6]);
    assert.equal(await panel.needsInfiltration("甲"), false);
    execute("tide", { mood1: "心2" }, [4]);
    const card = await panel.character();
    assert.deepEqual(card.wet, ["心0", "心1", "心2"]);
    assert.equal(card.infiltrationDue, true);
    await panel.settleInfiltration("甲", card.wet, "钟声");
    assert.deepEqual((await states()).slice(0, 3), [2, 2, 2]);
    assert.equal((await panel.character()).fragments.length, 1);
    assert.equal((await panel.progress()).dreamPointer, 1);
    assert.throws(() => execute("wind", { mood: "心0" }), /湿格/);
    execute("dry");
    assert.deepEqual((await states()).slice(0, 3), [3, 3, 3]);
    assert.equal((await states())[12], 1);
    assert.deepEqual((await panel.character()).wet, []);
    assert.throws(() => execute("tide", { mood1: "心0" }), /正常心境/);
    execute("wind", { mood: "心0" });
    assert.deepEqual((await states()).slice(0, 3), [0, 3, 3]);
    execute("dry", { phase: "wet" });
    assert.deepEqual((await states()).slice(0, 3), [0, 0, 0]);
});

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
