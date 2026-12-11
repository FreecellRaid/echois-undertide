import { onMounted, onUnmounted, shallowRef } from "vue";
import {
    count,
    initial,
    profileKeys,
    zoneKeys,
    type Aspect,
    type Keyword,
    type Mood,
    type State,
    type payload,
} from "./model";
import bundledMoods from "../../data/mood_presets.json";
import bundledKeywords from "../../data/mood_keywords.json";

export function usePlatform(onRestore: (state: State) => void) {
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
        const next = initial();
        for (const key of profileKeys) next[key] = String(data[key] ?? "");
        for (const zone of zoneKeys) {
            next[zone] = next[zone].map((empty, index) => {
                const row = data[zone]?.[index];
                return row
                    ? {
                          aspect: row.aspect === "暗" ? "暗" : "亮",
                          text: String(row.text ?? ""),
                          alias: String(row.alias ?? ""),
                      }
                    : empty;
            });
        }
        onRestore(next);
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

export function useMoodLibrary() {
    const moods = shallowRef(bundledMoods as Mood[]);
    const keywords = shallowRef(bundledKeywords as Keyword[]);
    onMounted(() => {
        void loadShared("mood_presets.json", moods, isMoodRow);
        void loadShared("mood_keywords.json", keywords, isKeywordRow);
    });
    return { moods, keywords };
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
async function loadShared<T extends { aspect: Aspect }>(
    name: string,
    target: { value: T[] },
    valid: (row: unknown) => row is T,
) {
    const api = (window as Window & { EI?: DataAPI }).EI;
    if (!api?.dataFiles?.includes(name)) return;
    try {
        const rows = await api.loadData(name);
        if (
            Array.isArray(rows) &&
            rows.every(valid) &&
            (["亮", "暗"] as const).every(
                (face) =>
                    rows.filter((row) => row.aspect === face).length >=
                    count("pool"),
            )
        ) {
            target.value = rows;
        }
    } catch {
        /* Keep the bundled dictionary available when EI data is unavailable. */
    }
}
