import { onMounted, onUnmounted, shallowRef } from "vue";
import {
    count,
    initial,
    isAnchorStatus,
    profileKeys,
    restoreMoodState,
    zoneKeys,
    type Aspect,
    type Keyword,
    type Mood,
    type Preset,
    type State,
    type payload,
} from "./model";

export function usePlatform(
    onRestore: (data: Record<string, unknown>) => void,
) {
    const embedded = window.parent !== window;
    function restore(event: MessageEvent) {
        if (
            !embedded ||
            event.source !== window.parent ||
            event.data?.type !== "echoisland-restore-draft"
        )
            return;
        const data = event.data.data;
        if (!data || typeof data !== "object") return;
        onRestore(data);
    }
    window.addEventListener("message", restore);
    onUnmounted(() => window.removeEventListener("message", restore));

    return {
        embedded,
        save(state: State) {
            if (embedded)
                window.parent.postMessage(
                    { type: "echoisland-save-draft", data: state },
                    "*",
                );
        },
        submit(card: ReturnType<typeof payload>) {
            if (embedded) window.parent.postMessage(card, "*");
        },
    };
}

export function restoreDraft(
    preset: Preset,
    data: Record<string, unknown>,
): State {
    const next = initial(preset);
    for (const key of profileKeys) next[key] = String(data[key] ?? "");
    if (isAnchorStatus(data.anchorStatus))
        next.anchorStatus = data.anchorStatus;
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

const files = {
    preset: "character_preset.json",
    moods: "mood_presets.json",
    keywords: "mood_keywords.json",
} as const;
type DataFile = (typeof files)[keyof typeof files];

async function readData(name: DataFile): Promise<unknown> {
    if (import.meta.env.DEV) {
        if (name === files.preset)
            return (await import("../../data/character_preset.json")).default;
        if (name === files.moods)
            return (await import("../../data/mood_presets.json")).default;
        return (await import("../../data/mood_keywords.json")).default;
    }
    const api = (window as Window & { EI?: DataAPI }).EI;
    if (!api?.dataFiles?.includes(name))
        throw new Error(`缺少数据文件 ${name}`);
    return api.loadData(name);
}

function parsePreset(value: unknown): Preset | undefined {
    if (!value || typeof value !== "object") return;
    const { version, id, revision, poolSize, growthSize, maxAspectDifference } =
        value as Partial<Preset> & { id?: unknown; revision?: unknown };
    const integer = (n: unknown): n is number =>
        typeof n === "number" && Number.isInteger(n);
    const presetVersion =
        version === undefined &&
        hasText(id) &&
        integer(revision) &&
        revision >= 1
            ? `${id.trim()}-v${revision}`
            : version;
    if (
        hasText(presetVersion) &&
        integer(poolSize) &&
        poolSize > 0 &&
        integer(growthSize) &&
        growthSize >= 0 &&
        poolSize + growthSize <= 198 &&
        integer(maxAspectDifference) &&
        maxAspectDifference >= poolSize % 2 &&
        maxAspectDifference <= poolSize
    ) {
        return {
            version: presetVersion.trim(),
            poolSize,
            growthSize,
            maxAspectDifference,
        };
    }
}

export function useCreatorData(onPreset: (preset: Preset) => void) {
    const preset = shallowRef<Preset>();
    const moods = shallowRef<Mood[]>([]);
    const keywords = shallowRef<Keyword[]>([]);
    const presetError = shallowRef("");
    const libraryErrors = shallowRef<string[]>([]);

    async function loadLibrary<T extends { aspect: Aspect }>(
        name: DataFile,
        target: { value: T[] },
        valid: (row: unknown) => row is T,
        minimum: number,
    ) {
        try {
            const rows = await readData(name);
            if (
                !Array.isArray(rows) ||
                !rows.every(valid) ||
                !["亮", "暗"].every(
                    (face) =>
                        rows.filter((row) => row.aspect === face).length >=
                        minimum,
                )
            ) {
                throw new Error("格式无效或词条数量不足");
            }
            target.value = rows;
        } catch {
            libraryErrors.value = [...libraryErrors.value, name];
        }
    }

    onMounted(async () => {
        try {
            const config = parsePreset(await readData(files.preset));
            if (!config) throw new Error("规则预设格式无效");
            onPreset(config);
            preset.value = config;
            const minimum = Math.max(
                count(config, "pool"),
                count(config, "growth"),
            );
            void loadLibrary(files.moods, moods, isMoodRow, minimum);
            void loadLibrary(files.keywords, keywords, isKeywordRow, minimum);
        } catch {
            presetError.value = `无法加载 ${files.preset}。请检查角色模板或关联规则的数据文件，再重新打开创建器。`;
        }
    });
    return { preset, moods, keywords, presetError, libraryErrors };
}

type DataAPI = {
    dataFiles?: string[];
    loadData(name: string): Promise<unknown>;
};
function hasText(value: unknown): value is string {
    return typeof value === "string" && Boolean(value.trim());
}
function isMoodRow(value: unknown): value is Mood {
    return (
        hasAspect(value) &&
        "text" in value &&
        hasText(value.text) &&
        "alias" in value &&
        hasText(value.alias) &&
        "id" in value &&
        hasText(value.id)
    );
}
function isKeywordRow(value: unknown): value is Keyword {
    return hasAspect(value) && "keyword" in value && hasText(value.keyword);
}
function hasAspect(value: unknown): value is { aspect: Aspect } {
    return (
        typeof value === "object" &&
        value !== null &&
        "aspect" in value &&
        (value.aspect === "亮" || value.aspect === "暗")
    );
}
