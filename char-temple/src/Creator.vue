<script setup lang="ts">
import {
    computed,
    nextTick,
    onMounted,
    onUnmounted,
    reactive,
    ref,
    shallowRef,
    watch,
} from "vue";
import {
    DialogRoot,
    DialogOverlay,
    DialogContent,
    DialogTitle,
    DialogClose,
} from "reka-ui";
import Icon from "./Icon.vue";
import {
    count,
    draw,
    evaluate,
    initial,
    norm,
    payload,
    preset,
    profileFields,
    profileKeys,
    shorten,
    zoneKeys,
    zones,
} from "./model";
import type { Aspect, Keyword, Mood, Slot, State, Zone } from "./model";
import bundledMoods from "../../data/mood_presets.json";
import bundledKeywords from "../../data/mood_keywords.json";

const state = reactive(initial());
const result = computed(() => evaluate(state));
const undo = reactive<Partial<Record<Zone, Slot[]>>>({});
const checked = ref(false);
const message = ref("");
const embedded = window.parent !== window;
const activeSection = ref("profile");
const sections = { profile: "人物资料", story: "背景与锚点", ...zones };
const moods = shallowRef(bundledMoods as Mood[]);
const keywords = shallowRef(bundledKeywords as Keyword[]);
const pickerOpen = ref(false);
const activeSlot = ref({ zone: "pool" as Zone, index: 0 });
const query = ref("");
const filter = ref("");
const searchInput = ref<HTMLInputElement>();
const options = computed(() =>
    moods.value.filter(
        (row) =>
            (!filter.value || row.aspect === filter.value) &&
            norm(row.text + " " + row.alias).includes(norm(query.value)),
    ),
);
const age = computed({
    get: () => state.age,
    set: (value) => {
        state.age = String(value);
    },
});
const usedGrowth = computed(
    () =>
        state.growth.filter((row) => row.text.trim() || row.alias.trim())
            .length,
);
const unbalanced = computed(
    () =>
        result.value.filled === count("pool") &&
        Math.abs(2 * result.value.lights - result.value.filled) >
            preset.maxAspectDifference,
);

function snapshot(): State {
    return JSON.parse(JSON.stringify(state));
}
function save() {
    if (embedded)
        parent.postMessage(
            { type: "echoisland-save-draft", data: snapshot() },
            "*",
        );
}
let restoring = false;
watch(
    state,
    () => {
        if (restoring) return;
        message.value = "";
        save();
    },
    { flush: "post" },
);

function restore(event: MessageEvent) {
    if (
        !embedded ||
        event.source !== parent ||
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
        delete undo[zone];
    }
    restoring = true;
    Object.assign(state, next);
    checked.value = false;
    message.value = "";
    pickerOpen.value = false;
    void nextTick(() => {
        restoring = false;
    });
}
window.addEventListener("message", restore);

function updateAlias(event: Event, slot: Slot) {
    if ((event as InputEvent).isComposing) return;
    const input = event.target as HTMLInputElement;
    slot.alias = input.value = shorten(input.value);
}
function redraw(zone: Zone, keywordOnly: boolean) {
    try {
        const next = draw(zone, keywordOnly, moods.value, keywords.value);
        undo[zone] = state[zone];
        state[zone] = next;
    } catch (error) {
        message.value = error instanceof Error ? error.message : "重抽失败";
    }
}
function undoDraw(zone: Zone) {
    const previous = undo[zone];
    if (!previous) return;
    state[zone] = previous;
    delete undo[zone];
}
let pickerTrigger: HTMLElement | undefined;
function openPicker(zone: Zone, index: number, event: MouseEvent) {
    pickerTrigger = event.currentTarget as HTMLElement;
    activeSlot.value = { zone, index };
    query.value = "";
    filter.value = "";
    pickerOpen.value = true;
}
function choose(row: Mood) {
    const { zone, index } = activeSlot.value;
    state[zone][index] = {
        aspect: row.aspect,
        text: row.text,
        alias: shorten(row.alias),
    };
    delete undo[zone];
    pickerOpen.value = false;
}
function submit() {
    checked.value = true;
    const missing = profileKeys
        .filter((key) => !state[key].trim())
        .map((key) => profileFields[key]);
    if (missing.length) {
        message.value = "请填写：" + missing.join("、");
        return;
    }
    const age = Number(state.age);
    if (!Number.isInteger(age) || age < 12 || age > 16) {
        message.value = "年龄应为 12 到 16 岁的整数。";
        return;
    }
    if (result.value.errors.length) {
        message.value = result.value.errors[0];
        return;
    }
    const card = payload(snapshot(), result.value);
    if (new TextEncoder().encode(JSON.stringify(card)).length > 100000) {
        message.value = "角色数据超过平台大小限制，请缩短人物描述。";
        return;
    }
    if (embedded) {
        save();
        parent.postMessage(card, "*");
        message.value = "角色卡已发送至回声岛。";
    } else message.value = "本地校验通过。在回声岛角色模板中打开即可提交。";
}
function highlight() {
    for (const id of Object.keys(sections)) {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= 72)
            activeSection.value = id;
    }
    if (document.getElementById("profile")!.getBoundingClientRect().top > 72)
        activeSection.value = "profile";
}

type DataAPI = {
    dataFiles?: string[];
    loadData(name: string): Promise<unknown>;
};
const api = (window as Window & { EI?: DataAPI }).EI;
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
onMounted(() => {
    window.addEventListener("scroll", highlight, { passive: true });
    highlight();
    void loadShared("mood_presets.json", moods, isMoodRow);
    void loadShared("mood_keywords.json", keywords, isKeywordRow);
});
onUnmounted(() => {
    window.removeEventListener("message", restore);
    window.removeEventListener("scroll", highlight);
});
</script>

<template>
    <header>
        <div class="masthead">
            <small class="film">潮汐之下　／　试玩版</small>
            <h1>游离者角色卡</h1>
            <svg
                class="tide-mark"
                viewBox="0 0 200 130"
                fill="none"
                aria-hidden="true"
            >
                <g stroke="currentColor">
                    <ellipse
                        cx="100"
                        cy="67"
                        rx="92"
                        ry="54"
                        transform="rotate(-15 100 67)"
                        stroke-dasharray="1 4"
                    />
                    <ellipse
                        cx="100"
                        cy="67"
                        rx="80"
                        ry="43"
                        transform="rotate(-15 100 67)"
                    />
                    <path
                        fill="var(--gold)"
                        d="m103 12 5 31 20-17-9 24 30-9-20 17 34 3-31 9 26 13-33-1 16 23-26-16 4 27-16-23-10 26 1-30-26 17 14-23-33 5 25-17-32-6 31-6-21-16 31 6-10-26 21 19z"
                    />
                    <g transform="rotate(-15 102 67)">
                        <path
                            fill="var(--sheet)"
                            stroke-width="2"
                            d="M76 67q22-30 51 0-23 28-51 0Z"
                        />
                        <circle cx="102" cy="66" r="9" fill="currentColor" />
                        <circle
                            cx="105"
                            cy="63"
                            r="2"
                            fill="var(--sheet)"
                            stroke="none"
                        />
                    </g>
                </g>
            </svg>
        </div>
    </header>
    <nav aria-label="表单导航">
        <a
            v-for="(label, id) in sections"
            :key="id"
            :href="'#' + id"
            :aria-current="activeSection === id ? 'location' : undefined"
            >{{ label }}</a
        >
    </nav>
    <main>
        <section id="profile">
            <h2>人物资料</h2>
            <div class="profile">
                <label
                    >姓名<input
                        id="name"
                        v-model="state.name"
                        maxlength="200"
                        autocomplete="off"
                /></label>
                <label
                    >年龄<input
                        id="age"
                        v-model="age"
                        type="number"
                        min="12"
                        max="16"
                        placeholder="12–16"
                /></label>
                <label
                    >性别<input
                        id="gender"
                        v-model="state.gender"
                        maxlength="10000"
                /></label>
            </div>
            <label
                >外貌特征<textarea
                    id="appearance"
                    v-model="state.appearance"
                    rows="2"
                    maxlength="10000"
                ></textarea>
            </label>
        </section>
        <section id="story">
            <h2>背景与锚点</h2>
            <label
                >背景故事<textarea
                    id="background"
                    v-model="state.background"
                    rows="3"
                    maxlength="10000"
                    placeholder="用三五句话写下日常，以及至少一个与现实世界的牵绊。"
                ></textarea>
            </label>
            <label
                >现实锚点<input
                    id="anchor"
                    v-model="state.anchor"
                    maxlength="10000"
                    placeholder="一件随身携带、对你意义非凡的物品"
            /></label>
        </section>
        <section v-for="zone in zoneKeys" :id="zone" :key="zone">
            <h2>{{ zones[zone] }}</h2>
            <output v-if="zone === 'pool'"
                >已填 {{ result.filled }} / {{ count(zone) }}　亮
                {{ result.lights }} · 暗
                {{ result.filled - result.lights }}</output
            >
            <output v-else>已用 {{ usedGrowth }} / {{ count(zone) }}</output>
            <div class="actions">
                <button data-action="preset" @click="redraw(zone, false)">
                    <Icon name="preset" />重抽全部心境
                </button>
                <button data-action="keyword" @click="redraw(zone, true)">
                    <Icon name="keyword" />重抽全部关键词
                </button>
                <button
                    v-if="undo[zone]"
                    data-action="undo"
                    @click="undoDraw(zone)"
                >
                    <Icon name="undo" />撤销重抽
                </button>
            </div>
            <p class="note">
                {{
                    zone === "growth" ? "成长格可留空。" : ""
                }}重抽会替换本区全部槽位。仅抽关键词会清空原句。
            </p>
            <p v-if="zone === 'pool' && unbalanced" class="balance error">
                亮暗差超过 {{ preset.maxAspectDifference }}，请调整面向。
            </p>
            <div class="slots">
                <div
                    v-for="(slot, i) in state[zone]"
                    :key="i"
                    class="slot"
                    :data-aspect="slot.aspect"
                    @input="delete undo[zone]"
                >
                    <div class="slot-head">
                        <strong>{{ String(i + 1).padStart(2, "0") }}</strong>
                        <select
                            v-model="slot.aspect"
                            data-field="aspect"
                            :aria-label="zones[zone] + ' ' + (i + 1) + ' 面向'"
                            @change="delete undo[zone]"
                        >
                            <option value="亮">亮面</option>
                            <option value="暗">暗面</option>
                        </select>
                        <button
                            data-action="choose"
                            @click="openPicker(zone, i, $event)"
                        >
                            <Icon name="choose" />选预设
                        </button>
                    </div>
                    <label
                        >原句<textarea
                            v-model="slot.text"
                            rows="2"
                            maxlength="500"
                            data-field="text"
                        ></textarea>
                    </label>
                    <label
                        >别名（最多 8 字）<input
                            :value="slot.alias"
                            data-field="alias"
                            :placeholder="
                                result.details[zone][i].alias ||
                                '留空时取自原句'
                            "
                            @input="updateAlias($event, slot)"
                            @compositionend="updateAlias($event, slot)"
                    /></label>
                    <small
                        v-if="
                            result.details[zone][i].alias &&
                            slot.alias.trim() !== result.details[zone][i].alias
                        "
                        class="resolved"
                        >落卡别名：{{ result.details[zone][i].alias }}</small
                    >
                    <div v-if="checked || slot.text.trim()" class="error">
                        {{ result.details[zone][i].error }}
                    </div>
                </div>
            </div>
        </section>
        <footer>
            <button id="submit" class="primary" @click="submit">
                <Icon name="submit" />提交角色卡
            </button>
            <p id="message" role="status">{{ message }}</p>
        </footer>
    </main>
    <DialogRoot v-model:open="pickerOpen">
        <DialogOverlay class="picker-overlay" />
        <DialogContent
            class="picker-dialog"
            :aria-describedby="undefined"
            @open-auto-focus.prevent="searchInput?.focus()"
            @close-auto-focus.prevent="pickerTrigger?.focus()"
        >
            <div class="dialog-head">
                <DialogTitle as="h2">选择预设心境</DialogTitle>
                <DialogClose id="closePicker"
                    ><Icon name="close" />关闭</DialogClose
                >
            </div>
            <label
                >搜索原句或别名<input
                    id="query"
                    ref="searchInput"
                    v-model="query"
                    type="search"
            /></label>
            <label
                >面向<select id="filter" v-model="filter">
                    <option value="">全部</option>
                    <option>亮</option>
                    <option>暗</option>
                </select></label
            >
            <div id="options">
                <button
                    v-for="(row, i) in options"
                    :key="row.id || i"
                    @click="choose(row)"
                >
                    {{ row.aspect }} · {{ row.text }}　({{ row.alias }})
                </button>
                <p v-if="!options.length">没有匹配的心境</p>
            </div>
        </DialogContent>
    </DialogRoot>
</template>
