import { test } from "node:test";
import assert from "node:assert/strict";
import { createPanel } from "../src/panel.mjs";

function fixture() {
    const data = new Map([["角色.玩家", ["甲", "乙"]], ["梦的指针", 2], ["夜次", 1]]);
    for (const name of ["甲", "乙"]) {
        const rows = ["一", "二", "三", "四"].map((别名, i) => ({ 别名, 区域: i === 3 ? "growth" : "pool" }));
        data.set("角色." + name + ".心境表", rows);
        for (const r of rows) data.set("角色." + name + "." + r.别名, 1);
    }
    const messages = [];
    const ei = {
        me: "甲", get isGM() { return this.me === "GM"; }, now: { players: ["甲", "乙"] },
        subscribe: () => () => {}, read: async k => structuredClone(data.get(k)),
        assign: async (k, v) => {
            if (typeof k === "string") data.set(k, v);
            else for (const [key, value] of Object.entries(k)) data.set(key, value);
        },
        msg: m => messages.push(m),
        st: async (name, exp) => {
            for (const pair of exp.split(",")) {
                const [alias, value] = pair.split("=");
                data.set("角色." + name + "." + alias, Number(value));
            }
        },
    };
    return { data, ei, messages };
}
test("观看者自骰、授权只读、DK 代骰", async () => {
    const { ei, messages } = fixture();
    const panel = await createPanel(ei);
    panel.toggleMood("一");
    panel.roll();
    ei.me = "乙";
    panel.roll();
    await assert.rejects(panel.character("甲"));
    ei.me = "GM";
    panel.selectTarget("乙");
    panel.roll();
    await panel.grantView("乙", true);
    ei.me = "乙";
    assert.equal((await panel.overview()).length, 2);
    await assert.rejects(panel.grantView("甲", true));
    assert.deepEqual(messages, [".tide 一", ".tide", "%乙%.tide"]);
    panel.dispose();
});
test("渗透结算中断可续做，成长圈、其他角色不受影响", async () => {
    const { data, ei } = fixture();
    ei.me = "GM";
    const panel = await createPanel(ei);
    await assert.rejects(panel.beginInfiltration("甲", ["一", "二", "四"]));
    const id = await panel.beginInfiltration("甲", ["一", "二", "三"]);
    assert.equal((await panel.character("甲")).wet.length, 3);
    const assign = ei.assign;
    ei.assign = async (k, v) => {
        if (typeof k === "object") throw Error("RATE_LIMITED");
        await assign(k, v);
    };
    await assert.rejects(panel.finishInfiltration(id, { description: "逆流的雨" }), /RATE_LIMITED/);
    ei.assign = assign;
    await panel.finishInfiltration(id);
    const card = await panel.character("甲");
    assert.deepEqual(card.moods.map(m => m.state), [2, 2, 2, 1]);
    assert.equal(card.fragments.length, 1);
    assert.equal((await panel.character("乙")).fragments.length, 0);
    assert.equal(data.get("梦的指针"), 3);
    await assert.rejects(panel.finishInfiltration(id));
    await panel.advancePointer(-1);
    assert.equal(data.get("梦的指针"), 2);
    panel.dispose();
});
test("DK 可手动修正、撤回全览、取消渗透及关闭指针联动", async () => {
    const { ei } = fixture();
    ei.me = "GM";
    const panel = await createPanel(ei);
    await panel.setRoom("梦的指针", 5);
    const fragment = await panel.saveFragment("乙", { description: "雨" });
    await panel.saveFragment("乙", { id: fragment, description: "灰色的雨", active: false });
    const [entry] = (await panel.character("乙")).fragments;
    assert.equal(entry.active, false);
    assert.equal(entry.description, "灰色的雨");
    await panel.removeFragment("乙", fragment);
    const aliases = ["一", "二", "三"];
    const cancelled = await panel.beginInfiltration("甲", aliases);
    await panel.cancelInfiltration(cancelled);
    assert.equal((await panel.character("甲")).infiltrationDue, true);
    const id = await panel.beginInfiltration("甲", aliases);
    await panel.finishInfiltration(id, { description: "倒流的河", pointerDelta: 0 });
    assert.equal((await panel.room()).梦的指针, 5);
    await panel.setMoods("甲", aliases, 0);
    assert.deepEqual((await panel.character("甲")).wet, []);
    await panel.grantView("甲", true);
    await panel.grantView("甲", false);
    ei.me = "甲";
    await assert.rejects(panel.room());
    await assert.rejects(panel.character("乙"));
    await assert.rejects(panel.setMoods("乙", ["一"], 2));
    panel.dispose();
});
test("PL 可记录自己的碎片并向 DK 提请渗透", async () => {
    const { ei } = fixture();
    const panel = await createPanel(ei);
    await panel.addPersonalFragment("甲", "倒流的雨");
    await assert.rejects(panel.addPersonalFragment("乙", "门"));
    await panel.requestInfiltration("甲", ["一", "二", "三"]);
    ei.me = "GM";
    const card = await panel.character("甲");
    assert.equal(card.fragments[0].description, "倒流的雨");
    await panel.beginInfiltration("甲", card.request.aliases);
    assert.equal((await panel.character("甲")).request, null);
    assert.equal((await panel.character("乙")).fragments.length, 0);
    panel.dispose();
});
