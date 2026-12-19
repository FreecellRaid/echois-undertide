import {
    moodFields,
    normalizeName,
    parseMoodState,
    type MoodState,
    type Zone,
} from "@undertide/core";

export type Mood = { alias: string; text: string; region: Zone };

export function readMoods(): Mood[] {
    if (!character) throw new Error("请先选择一张角色卡");
    let table = getAttr(character, moodFields.moods);
    if (typeof table === "string") {
        try {
            table = JSON.parse(table);
        } catch {
            throw new Error("角色卡的心境表格式无效");
        }
    }
    if (!Array.isArray(table) || table.length === 0) {
        throw new Error("无法读取角色卡的心境表，请检查当前角色和平台读取权限");
    }
    const aliases = new Set<string>();
    return table.map((row) => {
        const alias = row?.[moodFields.alias];
        const text = row?.[moodFields.text];
        const region = row?.[moodFields.region];
        if (
            (region !== "pool" && region !== "growth") ||
            typeof alias !== "string" ||
            !alias.trim() ||
            typeof text !== "string"
        ) {
            throw new Error("角色卡的心境表格式无效");
        }
        const key = normalizeName(alias);
        if (aliases.has(key)) throw new Error("角色卡存在重复心境别名：" + alias);
        aliases.add(key);
        return { alias, text, region };
    });
}

export function findMood(moods: Mood[], input: string) {
    const key = normalizeName(input);
    const matches = moods.filter(
        (mood) => normalizeName(mood.alias) === key || normalizeName(mood.text) === key,
    );
    if (matches.length > 1) throw new Error("心境名称有歧义：" + input);
    return matches[0];
}

export function requireMood(moods: Mood[], input: string) {
    const mood = findMood(moods, input);
    if (!mood) throw new Error("未找到心境：" + input);
    return mood;
}

export function moodState(mood: Mood) {
    const value = parseMoodState(mood.region, getAttr(character, mood.alias));
    if (value === undefined) throw new Error("无法读取心境状态：" + mood.alias);
    return value;
}

export function moodAssignment(mood: Mood, state: MoodState) {
    // The platform parses these strings as .st expressions.
    if (mood.alias.length > 198 || !/^[\p{L}\p{M}\p{N}_]+$/u.test(mood.alias)) {
        throw new Error("此别名无法通过指令写入，请在角色卡手动调整：" + mood.alias);
    }
    return mood.alias + "=" + state;
}

export function moodEffectBatch(assignments: string[]) {
    const effects: { type: "modifyAttr"; target: "self"; value: string }[] = [];
    let written = 0;
    let batch = "";
    for (const assignment of assignments) {
        if (batch && batch.length + assignment.length + 1 > 200) {
            effects.push({ type: "modifyAttr", target: "self", value: batch });
            batch = "";
            if (effects.length === 10) break;
        }
        batch = batch ? batch + "," + assignment : assignment;
        written++;
    }
    if (batch) effects.push({ type: "modifyAttr", target: "self", value: batch });
    return { effects, written };
}

export function moodEffects(assignments: string[]) {
    const { effects, written } = moodEffectBatch(assignments);
    if (written < assignments.length) throw new Error("心境太多，超出单次属性更新上限");
    return effects;
}
