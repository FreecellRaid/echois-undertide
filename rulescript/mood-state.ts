import {
    decodeMoodTable,
    moodPatch,
    moodFields,
    normalizeName,
    type MoodState,
} from "@undertide/core";

export type Mood = ReturnType<typeof decodeMoodTable>[number];

export function readMoods() {
    if (!character) throw new Error("请先选择一张角色卡");
    let table = getAttr(character, moodFields.moods);
    if (typeof table === "string") {
        try {
            table = JSON.parse(table);
        } catch {
            throw new Error("心境表格式无效");
        }
    }
    return decodeMoodTable(table, getAttr(character, moodFields.exemptions));
}

export function findMood(moods: Mood[], input: string) {
    const key = normalizeName(input);
    const alias = moods.find((m) => normalizeName(m.alias) === key);
    if (alias) return alias;
    const matches = moods.filter((m) => normalizeName(m.text) === key);
    if (matches.length > 1) throw new Error("心境有歧义，请用简称");
    return matches[0];
}

export function moodEffects(moods: Mood[], updates: Map<Mood, MoodState>) {
    if (!updates.size) return [];
    return Object.entries(moodPatch(moods, updates)).map(
        ([path, value]): SetFieldEffect => ({
            type: "setField",
            target: "self",
            path,
            value,
        }),
    );
}
