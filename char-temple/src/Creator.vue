<script setup lang="ts">
import { computed, nextTick, reactive, ref, shallowRef, watch } from "vue";
import Icon from "./Icon.vue";
import CreatorHeader from "./components/CreatorHeader.vue";
import CharacterProfile from "./components/CharacterProfile.vue";
import MoodZone from "./components/MoodZone.vue";
import MoodPicker from "./components/MoodPicker.vue";
import {
    draw,
    evaluate,
    initial,
    payload,
    profileFields,
    profileKeys,
    shorten,
    zoneKeys,
    type Mood,
    type Slot,
    type State,
    type Zone,
} from "./model";
import { usePlatform, useMoodLibrary } from "./platform";

const state = reactive(initial());
const result = computed(() => evaluate(state));
const undo = reactive<Partial<Record<Zone, Slot[]>>>({});
const checked = ref(false);
const message = ref("");
const { moods, keywords } = useMoodLibrary();
const pickerOpen = ref(false);
const activeSlot = ref({ zone: "pool" as Zone, index: 0 });
const pickerTrigger = shallowRef<HTMLElement>();
let restoring = false;

function snapshot(): State {
    return JSON.parse(JSON.stringify(state));
}

const platform = usePlatform((next) => {
    restoring = true;
    Object.assign(state, next);
    for (const zone of zoneKeys) delete undo[zone];
    checked.value = false;
    message.value = "";
    pickerOpen.value = false;
    void nextTick(() => {
        restoring = false;
    });
});

watch(
    state,
    () => {
        if (restoring) return;
        message.value = "";
        platform.save(snapshot());
    },
    { flush: "post" },
);

function editSlot(zone: Zone, index: number, change: Partial<Slot>) {
    Object.assign(state[zone][index], change);
    delete undo[zone];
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
function openPicker(zone: Zone, index: number, event: MouseEvent) {
    pickerTrigger.value = event.currentTarget as HTMLElement;
    activeSlot.value = { zone, index };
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
    if (platform.embedded) {
        platform.save(card.creatorState);
        platform.submit(card);
        message.value = "角色卡已发送至回声岛。";
    } else message.value = "本地校验通过。在回声岛角色模板中打开即可提交。";
}
</script>

<template>
    <CreatorHeader />
    <main>
        <CharacterProfile
            :profile="state"
            @edit="(key, value) => (state[key] = value)"
        />
        <MoodZone
            v-for="zone in zoneKeys"
            :key="zone"
            :zone="zone"
            :slots="state[zone]"
            :result="result"
            :checked="checked"
            :can-undo="Boolean(undo[zone])"
            @edit="(index, change) => editSlot(zone, index, change)"
            @choose="(index, event) => openPicker(zone, index, event)"
            @redraw="redraw(zone, $event)"
            @undo="undoDraw(zone)"
        />
        <footer id="submission" tabindex="-1">
            <button id="submit" class="primary" @click="submit">
                <Icon name="submit" />提交角色卡
            </button>
            <p id="message" role="status">{{ message }}</p>
        </footer>
    </main>

    <MoodPicker
        v-model:open="pickerOpen"
        :moods="moods"
        :trigger="pickerTrigger"
        @choose="choose"
    />
</template>
