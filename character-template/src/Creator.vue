<script setup lang="ts">
import { computed, nextTick, reactive, ref, shallowRef, watch } from "vue";
import { CheckCircleIcon } from "@solar-icons/vue/bold-duotone/check-circle";
import CreatorHeader from "./components/CreatorHeader.vue";
import CreatorNav from "./components/CreatorNav.vue";
import CharacterProfile from "./components/CharacterProfile.vue";
import MoodZone from "./components/MoodZone.vue";
import MoodPicker from "./components/MoodPicker.vue";
import {
    draw,
    restoreDraft,
    evaluate,
    initial,
    payload,
    shorten,
    zoneKeys,
    type Mood,
    type Slot,
    type State,
    type Zone,
} from "./model";
import { usePlatform, useCreatorData } from "./platform";

const state = ref<State>();
const undo = reactive<Partial<Record<Zone, Slot[]>>>({});
const message = ref("");
const includeMoodIndex = ref(false);
const pickerOpen = ref(false);
const activeSlot = ref({ zone: "pool" as Zone, index: 0 });
const pickerTrigger = shallowRef<HTMLElement>();
let restoring = false;

let pendingDraft: Record<string, unknown> | undefined;
const { preset, moods, keywords, presetError, libraryErrors } = useCreatorData(
    (config) => {
        state.value = pendingDraft
            ? restoreDraft(config, pendingDraft)
            : initial(config);
        pendingDraft = undefined;
    },
);
const result = computed(() =>
    preset.value && state.value
        ? evaluate(preset.value, state.value)
        : undefined,
);

function snapshot(state: State): State {
    return JSON.parse(JSON.stringify(state));
}

const platform = usePlatform((data) => {
    includeMoodIndex.value = false;
    if (!preset.value) {
        pendingDraft = data;
        return;
    }
    restoring = true;
    state.value = restoreDraft(preset.value, data);
    for (const zone of zoneKeys) delete undo[zone];
    message.value = "";
    pickerOpen.value = false;
    void nextTick(() => {
        restoring = false;
    });
});

watch(
    state,
    (current, previous) => {
        if (restoring || !current || !previous) return;
        message.value = "";
        platform.save(snapshot(current));
    },
    { flush: "post", deep: true },
);

function editSlot(zone: Zone, index: number, change: Partial<Slot>) {
    if (!state.value) return;
    Object.assign(state.value[zone][index], change);
    delete undo[zone];
}

function redraw(zone: Zone, keywordOnly: boolean) {
    if (!preset.value || !state.value) return;
    try {
        const next = draw(
            preset.value,
            zone,
            keywordOnly,
            moods.value,
            keywords.value,
        );
        undo[zone] = state.value[zone];
        state.value[zone] = next;
    } catch (error) {
        message.value = error instanceof Error ? error.message : "重抽失败";
    }
}
function undoDraw(zone: Zone) {
    const previous = undo[zone];
    if (!previous || !state.value) return;
    state.value[zone] = previous;
    delete undo[zone];
}
function openPicker(zone: Zone, index: number, event: MouseEvent) {
    pickerTrigger.value = event.currentTarget as HTMLElement;
    activeSlot.value = { zone, index };
    pickerOpen.value = true;
}
function choose(row: Mood) {
    const { zone, index } = activeSlot.value;
    if (!state.value) return;
    state.value[zone][index] = {
        ...state.value[zone][index],
        aspect: row.aspect,
        text: row.text,
        alias: shorten(row.alias),
    };
    delete undo[zone];
    pickerOpen.value = false;
}
function submit() {
    const config = preset.value,
        current = state.value,
        evaluation = result.value;
    if (!config || !current || !evaluation) return;
    const errors: string[] = [];
    if (!current.name.trim()) errors.push("角色姓名未填写");
    if (current.age.trim() && !Number.isFinite(Number(current.age))) {
        errors.push("角色年龄数字无效");
    }
    errors.push(...evaluation.errors);
    if (errors.length) {
        message.value = errors.join("；");
        return;
    }
    const card = payload(
        config,
        snapshot(current),
        evaluation,
        includeMoodIndex.value,
    );
    if (new TextEncoder().encode(JSON.stringify(card)).length > 100000) {
        message.value = "角色数据大小超过回声岛限制，请缩短人物描述";
        return;
    }
    if (platform.embedded) {
        platform.save(card.creatorState);
        platform.submit(card);
        message.value = includeMoodIndex.value
            ? "已发送含心境索引的角色卡，请在回声岛确认是否保存成功"
            : "角色卡已发送至回声岛";
    } else message.value = "本地校验通过，在回声岛角色模板中打开即可提交";
}
</script>

<template>
    <main v-if="!preset || !state || !result">
        <p role="status">{{ presetError || "正在加载角色创建规则…" }}</p>
    </main>
    <template v-else>
        <CreatorHeader />
        <CreatorNav />
        <main>
            <p v-if="libraryErrors.length" class="error" role="status">
                无法加载
                {{
                    libraryErrors.join("、")
                }}，对应的选词或重抽暂不可用。仍可手动填写心境。
            </p>
            <CharacterProfile
                :profile="state"
                @anchor-status="
                    (value) => {
                        if (state) state.anchorStatus = value;
                    }
                "
                @edit="
                    (key, value) => {
                        if (state) state[key] = value;
                    }
                "
            />
            <MoodZone
                v-for="zone in zoneKeys"
                :key="zone"
                :zone="zone"
                :preset="preset"
                :has-moods="moods.length > 0"
                :has-keywords="keywords.length > 0"
                :slots="state[zone]"
                :result="result"
                :can-undo="Boolean(undo[zone])"
                @edit="(index, change) => editSlot(zone, index, change)"
                @choose="(index, event) => openPicker(zone, index, event)"
                @redraw="redraw(zone, $event)"
                @undo="undoDraw(zone)"
            />
            <footer class="anchor-submission" tabindex="-1">
                <div class="submit-info">
                    <label>
                        <input
                            v-model="includeMoodIndex"
                            type="checkbox"
                            @change="message = ''"
                        />
                        试传心境索引
                    </label>
                    <small v-if="includeMoodIndex">
                        附带简称和行号。若平台拒收，请取消勾选后再提交。
                    </small>
                    <p role="status">{{ message }}</p>
                </div>
                <button class="submit-button" @click="submit">
                    <CheckCircleIcon aria-hidden="true" />提交角色卡
                </button>
            </footer>
            <div
                class="icon-credit"
                title="https://creativecommons.org/licenses/by/4.0/"
            >
                模板图标来自 Solar Icons · CC BY 4.0
            </div>
        </main>

        <MoodPicker
            v-model:open="pickerOpen"
            :moods="moods"
            :trigger="pickerTrigger"
            @choose="choose"
        />
    </template>
</template>

<style scoped>
main {
    padding-inline: var(--gutter);
}
main {
    padding-block: 10px 32px;
}
.submit-button {
    background: var(--gold);
    color: var(--accent-ink);
    border-color: var(--ink);
    padding: 8px 20px;
    font-weight: 650;
    margin-left: auto;
    margin-bottom: 10px;
    flex: none;
}
footer {
    position: relative;
    margin-top: 24px;
    padding-bottom: 14px;
}
footer::after {
    position: absolute;
    inset: auto 0 0;
    pointer-events: none;
}
.icon-credit {
    color: var(--muted);
    text-align: right;
    font-size: small;
}

.anchor-submission {
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 12px;
}
.submit-info label {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
}
.submit-info input {
    width: auto;
    accent-color: var(--ink);
}
.submit-info p {
    margin: 0;
}
.submit-info {
    min-width: 0;
    margin: 0 0 10px;
    white-space: pre-line;
}
</style>
