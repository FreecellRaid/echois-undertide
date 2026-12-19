import assert from "node:assert/strict";
import { loadCommand } from "./commands.mjs";
import { initial, evaluate, payload } from "../character-template/src/model.ts";
import preset from "../data/character_preset.json" with { type: "json" };

export function game() {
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
    assert.deepEqual(
        Object.keys(attributes),
        scope.心境表.map((row) => row.简称),
    );
    for (const [alias, attr] of Object.entries(attributes)) data[key(alias)] = attr.value;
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
        const output = loadCommand(command)(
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
            if (effect.type === "sendMsg") {
                assert.ok(effect.value.length > 0 && effect.value.length <= 2000);
                continue;
            }
            assert.equal(effect.type, "setField");
            assert.equal(effect.target, "self");
            assert.ok(JSON.stringify(effect.value).length <= 2048);
            assert.ok(["心境表", "渗透豁免"].includes(effect.path));
            data[key(effect.path)] = structuredClone(effect.value);
        }
        return output;
    }
    return { ei, execute };
}
