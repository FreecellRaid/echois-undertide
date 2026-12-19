export const zones = { pool: "潮汐池", growth: "成长圈" } as const;
export type Zone = keyof typeof zones;
export const moodFields = {
    moods: "心境表",
    region: "区域",
    text: "原句",
    aspect: "面向",
    alias: "别名",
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

// 房间可能把数值转成字符串。沿用旧卡读取规则，只有潮汐池能出现状态 3。
export function parseMoodState(zone: Zone, value: unknown): MoodState | undefined {
    if (value === 0 || value === "0") return state.normal;
    if (value === 1 || value === "1") return state.wet;
    if (value === 2 || value === "2") return state.sunk;
    if (zone === "pool" && (value === 3 || value === "3")) return state.resurfaced;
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
