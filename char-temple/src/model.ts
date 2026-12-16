const profileFields = {
    name: "姓名",
    age: "年龄",
    gender: "性别",
    appearance: "外貌特征",
    background: "背景故事",
    anchor: "现实锚点",
};
const zones = { pool: "潮汐池", growth: "成长圈" };
export type Preset = {
    version: string;
    poolSize: number;
    growthSize: number;
    maxAspectDifference: number;
};
export type Zone = keyof typeof zones;
export type Aspect = "亮" | "暗";
export type MoodState = 0 | 1 | 2 | 3;
export type Mood = { id: string; aspect: Aspect; text: string; alias: string };
export type Slot = Omit<Mood, "id"> & { moodState: MoodState };
export const moodAspects = [
    { value: "亮", label: "亮面" },
    { value: "暗", label: "暗面" },
] as const;
export const moodStates = [
    { value: 0, label: "正常" },
    { value: 1, label: "潮湿" },
    { value: 2, label: "沉底" },
] as const;
export function restoreMoodState(zone: Zone, value: unknown): MoodState {
    if (value === 1 || (zone === "pool" && (value === 2 || value === 3)))
        return value;
    return 0;
}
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
const reserved = [
    "版本",
    "心境表",
    "锚点状态",
    ...Object.values(profileFields),
    "__proto__",
    "constructor",
    "prototype",
];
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
const shorten = (s: string, n = 8) => [...s].slice(0, n).join("");
const norm = (s: string) => s.trim().toLowerCase();
function uniqueAlias(base: string, used: Set<string>) {
    let alias = shorten(base);
    for (let n = 2; used.has(norm(alias)); n++) {
        const suffix = String(n);
        alias = shorten(base, 8 - suffix.length) + suffix;
    }
    return alias;
}
function evaluate(preset: Preset, state: State) {
    const errors = [];
    const rows: (Slot & { region: Zone })[] = [];
    const seenTexts = new Set();
    const used = new Set(reserved.map(norm));
    const explicit = state.pool.map((slot) => norm(slot.alias)).filter(Boolean);
    const protectedNames = new Set([...used, ...explicit]);
    let lights = 0;
    for (const zone of zoneKeys) {
        state[zone].forEach((slot, index) => {
            const text = slot.text.trim(),
                entered = slot.alias.trim();
            let alias = entered;
            if (zone === "pool") {
                const label = `心境 ${index + 1}`;
                if (!text) errors.push(`${label} 未填写`);
                else if (seenTexts.has(norm(text)))
                    errors.push(`${label} 的原句与前面的槽位重复`);
                if (
                    entered &&
                    (used.has(norm(entered)) ||
                        /[.$]/.test(entered) ||
                        [...entered].length > 8)
                )
                    errors.push(
                        `${label} 的别名重复、与角色字段冲突或格式无效`,
                    );
                seenTexts.add(norm(text));
                if (text && slot.aspect === "亮") lights++;
            }
            if ((text || entered) && (!entered || zone === "growth")) {
                const base = entered
                    ? entered.replace(/[.$]/g, "")
                    : text.replace(/[\p{P}\p{S}\s]/gu, "");
                alias = uniqueAlias(base || "心境", protectedNames);
            }
            if (text || entered) {
                used.add(norm(alias));
                protectedNames.add(norm(alias));
                rows.push({
                    region: zone,
                    text,
                    aspect: slot.aspect,
                    alias,
                    moodState: slot.moodState,
                });
            }
        });
    }
    const filled = state.pool.filter((slot) => slot.text.trim()).length;
    if (
        filled === count(preset, "pool") &&
        Math.abs(2 * lights - filled) > preset.maxAspectDifference
    )
        errors.push(
            "潮汐池亮暗数量差须在 " + preset.maxAspectDifference + " 以内",
        );
    return { rows, errors, filled, lights };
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
        taken = new Set(reserved.map(norm)),
        texts = new Set();
    for (const aspect of ["亮", "暗"] as const) {
        let needed = aspect === "亮" ? lights : size - lights;
        for (const row of shuffled<Mood | Keyword>(
            keywordOnly ? keywords : moods,
        )) {
            if (!needed) break;
            if (row.aspect !== aspect) continue;
            const alias = shorten("keyword" in row ? row.keyword : row.alias);
            const text = "keyword" in row ? "" : row.text;
            if (taken.has(norm(alias)) || (text && texts.has(norm(text))))
                continue;
            taken.add(norm(alias));
            texts.add(norm(text));
            result.push({ aspect, alias, text, moodState: 0 });
            needed--;
        }
        if (needed) throw new Error("词库中可用的心境不足");
    }
    return shuffled(result);
}
function payload(
    preset: Preset,
    state: State,
    result: ReturnType<typeof evaluate>,
) {
    const scope: Record<string, string | number | Record<string, string>[]> = {
        版本: preset.version,
    };
    for (const key of profileKeys) {
        if (key === "name") continue;
        const value = state[key].trim();
        if (value)
            scope[profileFields[key]] = key === "age" ? Number(value) : value;
    }
    scope["心境表"] = result.rows.map((row) => ({
        区域: row.region,
        原句: row.text,
        面向: row.aspect,
        别名: row.alias,
    }));
    const attributes: Record<
        string,
        { value: number; min: number; max?: number; category?: string }
    > = Object.create(null);
    for (const row of result.rows)
        attributes[row.alias] = {
            value: restoreMoodState(row.region, row.moodState),
            min: 0,
            max: row.region === "growth" ? 1 : 3,
            category: "心境",
        };
    attributes["锚点状态"] = {
        value: state.anchor.trim() ? state.anchorStatus : 0,
        min: 0,
        max: 2,
    };
    return {
        type: "echoisland-character-result",
        version: 1,
        name: state.name.trim(),
        attributes,
        scope,
        creatorState: state,
    };
}

export {
    profileFields,
    zones,
    count,
    initial,
    shorten,
    norm,
    evaluate,
    draw,
    payload,
};
