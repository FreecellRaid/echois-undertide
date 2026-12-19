import {
    aspectLabels,
    encodeMoodTable,
    moodTableError,
    moodFields,
    validMoodAlias,
    moodAliasLimit,
    moodTextLimit,
    stateLabels,
    type MoodEntry,
    normalizeName as norm,
    restoreMoodState,
    zones,
    type MoodState,
    type Zone,
} from "@undertide/core";

const profileFields = {
    name: "姓名",
    age: "年龄",
    gender: "性别",
    appearance: "外貌特征",
    background: "背景故事",
    anchor: "现实锚点",
};
export type Preset = {
    version: string;
    poolSize: number;
    growthSize: number;
    maxAspectDifference: number;
};
export type { Zone, MoodState };
export type Aspect = "亮" | "暗";
export type Mood = { id: string; aspect: Aspect; text: string; alias: string };
export type Slot = Omit<Mood, "id"> & { moodState: MoodState };
export const moodAspects = [
    { value: "亮", label: aspectLabels.亮 },
    { value: "暗", label: aspectLabels.暗 },
] as const;
export const moodStates = [
    { value: 0, label: stateLabels[0] },
    { value: 1, label: stateLabels[1] },
    { value: 2, label: stateLabels[2] },
] as const;
export { restoreMoodState, moodTextLimit, moodAliasLimit };
export type Keyword = { aspect: Aspect; keyword: string };
export type ProfileKey = keyof typeof profileFields;
export const anchorStatuses = [
    { value: 0, label: "有效" },
    { value: 1, label: "失效" },
    { value: 2, label: "已献出" },
] as const;
export type AnchorStatus = (typeof anchorStatuses)[number]["value"];
export function isAnchorStatus(value: unknown): value is AnchorStatus {
    return anchorStatuses.some((status) => status.value === value);
}
export type State = Record<ProfileKey, string> &
    Record<Zone, Slot[]> & { anchorStatus: AnchorStatus };
export const profileKeys = Object.keys(profileFields) as ProfileKey[];
export const zoneKeys = Object.keys(zones) as Zone[];
// 属性读取优先于角色变量，未填写的资料和以后才添加的碎片也要预留。
const reservedAliases = new Set(
    [
        ...Object.values(profileFields),
        "版本",
        moodFields.moods,
        moodFields.exemptions,
        "怪诞碎片",
        "锚点状态",
    ].map(norm),
);
const blank = (): Slot => ({ aspect: "亮", text: "", alias: "", moodState: 0 });
const count = (preset: Preset, zone: Zone) =>
    zone === "pool" ? preset.poolSize : preset.growthSize;
const initial = (preset: Preset): State => ({
    name: "",
    age: "",
    gender: "",
    appearance: "",
    background: "",
    anchor: "",
    anchorStatus: 1,
    pool: Array.from({ length: count(preset, "pool") }, blank),
    growth: Array.from({ length: count(preset, "growth") }, blank),
});
const shorten = (s: string, n: number = moodAliasLimit) => [...s].slice(0, n).join("");
function uniqueAlias(base: string, used: Set<string>) {
    base = shorten(base.replace(/[^\p{L}\p{M}\p{N}_]/gu, "") || "心境");
    if (!validMoodAlias(base)) base = shorten("心" + base);
    let alias = base;
    for (let n = 2; used.has(norm(alias)); n++) {
        const suffix = String(n);
        alias = shorten(base, moodAliasLimit - suffix.length) + suffix;
    }
    return alias;
}
function evaluate(preset: Preset, state: State) {
    const errors = [];
    const rows: MoodEntry[] = [];
    const seenTexts = new Set<string>();
    const used = new Set<string>();
    const explicit = state.pool.map((slot) => norm(slot.alias)).filter(Boolean);
    const protectedNames = new Set([...reservedAliases, ...explicit]);
    let lights = 0;
    for (const zone of zoneKeys) {
        state[zone].forEach((slot, index) => {
            const text = slot.text.trim(),
                entered = slot.alias.trim();
            const label = zones[zone] + "第 " + (index + 1) + " 格";
            if (zone === "pool") {
                if (!text) errors.push(label + "未填写心境");
                else if (seenTexts.has(norm(text))) errors.push(label + "的心境重复");
                seenTexts.add(norm(text));
                if (text && slot.aspect === "亮") lights++;
            }
            if (!text && !entered) return;
            if ([...text].length > moodTextLimit)
                errors.push(label + "的心境超过 " + moodTextLimit + " 字");
            if (reservedAliases.has(norm(entered)))
                errors.push(label + "的简称与角色字段「" + entered + "」同名，请更换简称");
            else if (entered && !validMoodAlias(entered))
                errors.push(
                    label +
                        "的简称须为 1–8 字的文字、数字或下划线，不能为纯数字、以 w 开头或使用 m 加数字等保留名称",
                );
            const alias =
                entered && zone === "pool" ? entered : uniqueAlias(entered || text, protectedNames);
            if (used.has(norm(alias))) errors.push(label + "的简称重复");
            if (restoreMoodState(zone, slot.moodState) !== slot.moodState)
                errors.push(label + "的状态无效");
            used.add(norm(alias));
            protectedNames.add(norm(alias));
            rows.push({
                region: zone,
                text,
                aspect: slot.aspect,
                alias,
                moodState: slot.moodState,
            });
        });
    }
    const table = encodeMoodTable(rows);
    const issue = moodTableError(table);
    if (issue) errors.push(issue);
    const filled = state.pool.filter((slot) => slot.text.trim()).length;
    if (
        filled === count(preset, "pool") &&
        Math.abs(2 * lights - filled) > preset.maxAspectDifference
    )
        errors.push("潮汐池亮暗数量差须在 " + preset.maxAspectDifference + " 以内");
    return { rows, table, errors, filled, lights };
}
function shuffled<T>(items: T[]) {
    const result = items.slice();
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}
function draw(
    preset: Preset,
    zone: Zone,
    keywordOnly: boolean,
    moods: Mood[],
    keywords: Keyword[],
) {
    const size = count(preset, zone),
        diff = preset.maxAspectDifference;
    const low = Math.ceil((size - diff) / 2),
        high = Math.floor((size + diff) / 2);
    const lights =
        zone === "pool"
            ? low + Math.floor(Math.random() * (high - low + 1))
            : Math.floor(Math.random() * (size + 1));
    const result: Slot[] = [],
        taken = new Set(reservedAliases),
        texts = new Set();
    for (const aspect of ["亮", "暗"] as const) {
        let needed = aspect === "亮" ? lights : size - lights;
        for (const row of shuffled<Mood | Keyword>(keywordOnly ? keywords : moods)) {
            if (!needed) break;
            if (row.aspect !== aspect) continue;
            const alias = shorten("keyword" in row ? row.keyword : row.alias);
            const text = "keyword" in row ? "" : row.text;
            if (taken.has(norm(alias)) || (text && texts.has(norm(text)))) continue;
            taken.add(norm(alias));
            texts.add(norm(text));
            result.push({ aspect, alias, text, moodState: 0 });
            needed--;
        }
        if (needed) throw new Error("词库中可用的心境不足");
    }
    return shuffled(result);
}
function payload(preset: Preset, state: State, result: ReturnType<typeof evaluate>) {
    const profile: Record<string, string | number> = {
        版本: preset.version,
    };
    for (const key of profileKeys) {
        if (key === "name") continue;
        const value = state[key].trim();
        if (value) profile[profileFields[key]] = key === "age" ? Number(value) : value;
    }
    if (result.errors.length) throw new Error(result.errors.join("；"));
    const scope = {
        ...profile,
        心境表: result.table,
        锚点状态: state.anchor.trim() ? state.anchorStatus : 0,
        渗透豁免: result.rows
            .filter((row) => row.moodState === 3)
            .map((row) => row.alias)
            .join(" "),
    };
    // 只为平台补全提供属性名。检定和结算始终以心境表为准。
    const attributes = Object.fromEntries(
        result.table.map((row, i) => [row.简称, { value: i + 1, category: "心境索引" }]),
    );
    return {
        type: "echoisland-character-result",
        version: 1,
        name: state.name.trim(),
        attributes,
        scope,
        creatorState: state,
    };
}

export { profileFields, zones, count, initial, shorten, norm, evaluate, draw, payload };

export function restoreDraft(preset: Preset, data: Record<string, unknown>): State {
    const next = initial(preset);
    for (const key of profileKeys) next[key] = String(data[key] ?? "");
    if (isAnchorStatus(data.anchorStatus)) next.anchorStatus = data.anchorStatus;
    for (const zone of zoneKeys) {
        next[zone] = next[zone].map((empty, index) => {
            const slots = data[zone];
            const row = Array.isArray(slots) ? slots[index] : undefined;
            return row
                ? {
                      aspect: row.aspect === "暗" ? "暗" : "亮",
                      text: String(row.text ?? ""),
                      alias: String(row.alias ?? ""),
                      moodState: restoreMoodState(zone, row.moodState),
                  }
                : empty;
        });
    }
    return next;
}
