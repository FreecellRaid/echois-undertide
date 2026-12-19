import { test } from "node:test";
import assert from "node:assert/strict";
import { game } from "./game.mjs";
import { createPanel } from "../sandbox-node/src/panel.ts";

test("建卡 → 检定 → 渗透 → 晾干 → 风干，成长圈不参与渗透或晾干", async (t) => {
    const { ei, execute } = game();
    const panel = await createPanel(ei);
    t.after(() => panel.dispose());
    // 故意改错索引，确认所有结算都只读心境表。
    await ei.assign({ "角色.甲.心0": 99 });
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
    assert.equal(await ei.read("角色.甲.心0"), 99);
});
