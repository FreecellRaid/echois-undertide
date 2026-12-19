export const zones = { pool: "潮汐池", growth: "成长圈" } as const;
export type Zone = keyof typeof zones;
export const moodFields = {
    moods: "心境表",
    region: "区域",
    text: "心境",
    aspect: "面向",
    alias: "简称",
    status: "状态",
    exemptions: "渗透豁免",
} as const;

export const state = { normal: 0, wet: 1, sunk: 2, resurfaced: 3 } as const;
export type MoodState = (typeof state)[keyof typeof state];

export function normalizeName(text: string) {
    return text.trim().toLowerCase();
}

export function restoreMoodState(zone: Zone, value: unknown): MoodState {
    if (
        value === state.wet ||
        (zone === "pool" && (value === state.sunk || value === state.resurfaced))
    )
        return value;
    return state.normal;
}

export function canRoll(value: MoodState | undefined) {
    return value === state.normal;
}

export function canWind(value: MoodState | undefined) {
    return value === state.wet || value === state.resurfaced;
}

export function countsForInfiltration(mood: { region: Zone; state: MoodState }) {
    return mood.region === "pool" && mood.state === state.wet;
}

// 两阶段都按本夜开始晾干前的状态判定，避免沉底格在同一夜被晾干两次。
export const dryingSteps = [
    { phase: "wet", matches: canWind, target: state.normal },
    {
        phase: "sunk",
        matches: (value: MoodState) => value === state.sunk,
        target: state.resurfaced,
    },
] as const;

export const moodTextLimit = 50;
export const moodAliasLimit = 8;
export const moodTableLimit = 2048;
export const aspectLabels = { 亮: "亮面", 暗: "暗面" } as const;
export const stateLabels = ["正常", "湿格", "沉底", "湿格"] as const;

// 首列既是平台行键也是指令参数。数字会被解释为行号，m 和 w 用于检定选项。
export function validMoodAlias(alias: string) {
    return (
        [...alias].length <= moodAliasLimit &&
        /^[\p{L}\p{M}\p{N}_]+$/u.test(alias) &&
        !/^(?:\d+$|m\d+$|w|__proto__$|constructor$|prototype$)/i.test(alias)
    );
}

export type MoodEntry = {
    alias: string;
    text: string;
    region: Zone;
    aspect: keyof typeof aspectLabels;
    moodState: MoodState;
};

export function encodeMoodTable(rows: MoodEntry[]) {
    return rows.map((row) => ({
        简称: row.alias,
        心境: row.text,
        区域: zones[row.region],
        面向: aspectLabels[row.aspect],
        状态: stateLabels[row.moodState],
    }));
}

export function moodTableError(table: unknown[]) {
    const size = JSON.stringify(table).length;
    if (size > moodTableLimit)
        return `心境表共 ${size} 字符，超过 ${moodTableLimit} 字符上限，请至少缩减 ${size - moodTableLimit} 字符`;
}

export type TableRow = ReturnType<typeof encodeMoodTable>[number];
export function decodeMoodTable(table: unknown, exempt: unknown) {
    if (!Array.isArray(table) || !table.length || typeof exempt !== "string")
        throw new Error("请检查角色的心境表和渗透豁免");
    const exceptions = new Set(exempt.split(" ").filter(Boolean));
    const seen = new Set<string>();
    const moods = table.map((row: TableRow, i) => {
        const { 简称: alias, 心境: text, 区域, 面向: aspect, 状态 } = row ?? {};
        const region: Zone = 区域 === zones.pool ? "pool" : "growth";
        const key = typeof alias === "string" ? normalizeName(alias) : "";
        const skip = exceptions.delete(alias);
        if (
            !key ||
            !validMoodAlias(alias) ||
            seen.has(key) ||
            区域 !== zones[region] ||
            typeof text !== "string" ||
            [...text].length > moodTextLimit ||
            (region === "pool" && !text.trim()) ||
            (aspect !== "亮面" && aspect !== "暗面") ||
            (状态 !== "正常" && 状态 !== "湿格" && 状态 !== "沉底") ||
            (region === "growth" && (状态 === "沉底" || skip)) ||
            (skip && 状态 !== "湿格")
        )
            throw new Error("心境表第" + (i + 1) + "行无效");
        seen.add(key);
        const state: MoodState = skip ? 3 : 状态 === "正常" ? 0 : 状态 === "湿格" ? 1 : 2;
        return { alias, text, region, aspect: aspect === "亮面" ? "亮" : "暗", state, row };
    });
    if (exceptions.size) throw new Error("渗透豁免与心境表不一致");
    return moods;
}

export function exemptions(moods: { alias: string; state: MoodState }[]) {
    return moods
        .filter((m) => m.state === state.resurfaced)
        .map((m) => m.alias)
        .join(" ");
}

export type DecodedMood = ReturnType<typeof decodeMoodTable>[number];

// 指令和面板从同一张快照生成整表，保留房间自行添加的列。
export function moodPatch(moods: DecodedMood[], updates: Map<DecodedMood, MoodState>) {
    const next = moods.map((m) => ({ ...m, state: updates.get(m) ?? m.state }));
    const table = next.map((m) => ({ ...m.row, 状态: stateLabels[m.state] }));
    const issue = moodTableError(table);
    if (issue) throw new Error(issue);
    const after = exemptions(next);
    return { 心境表: table, ...(after === exemptions(moods) ? {} : { 渗透豁免: after }) };
}
