<script setup lang="ts">
import { state, stateLabels } from "@undertide/core";
import { computed } from "vue";
import { Book2Icon } from "@solar-icons/vue/bold-duotone/book-2";
import {
    moodAspects,
    moodStates,
    moodTextLimit,
    shorten,
    type MoodState,
    type Slot,
    type Zone,
} from "../model";
import CycleControl from "./CycleControl.vue";

const props = defineProps<{
    slot: Slot;
    zone: Zone;
    index: number;
    label: string;
    canChoose: boolean;
}>();
const emit = defineEmits<{
    edit: [change: Partial<Slot>];
    choose: [event: MouseEvent];
}>();
const text = computed({
    get: () => props.slot.text,
    set: (value) => emit("edit", { text: value }),
});
const textLength = computed(() => [...text.value.trim()].length);
const aspect = computed({
    get: () => props.slot.aspect,
    set: (value) => emit("edit", { aspect: value }),
});
const stateOptions = computed(() => (props.zone === "pool" ? moodStates : moodStates.slice(0, 2)));
const moodState = computed<MoodState>({
    get: () => props.slot.moodState,
    set: (value) => emit("edit", { moodState: value }),
});

function updateAlias(event: Event) {
    if ((event as InputEvent).isComposing) return;
    const input = event.target as HTMLInputElement;
    input.value = shorten(input.value);
    emit("edit", { alias: input.value });
}
</script>

<template>
    <div class="slot mood-palette" :data-aspect="slot.aspect">
        <span class="slot-number" aria-hidden="true">{{ String(index + 1).padStart(2, "0") }}</span>
        <div class="slot-content">
            <div class="slot-head" :data-state="moodState">
                <input
                    class="slot-alias"
                    :value="slot.alias"
                    data-field="alias"
                    :aria-label="label + ' ' + (index + 1) + ' 简称，最多 8 字，用于检定指令'"
                    placeholder="点击填写简称"
                    @input="updateAlias"
                    @compositionend="updateAlias"
                />
                <div class="aspect-buttons">
                    <button
                        type="button"
                        data-action="choose"
                        :disabled="!canChoose"
                        @click="emit('choose', $event)"
                    >
                        <Book2Icon aria-hidden="true" />
                    </button>
                    <span
                        v-if="moodState === state.resurfaced"
                        class="resurfaced"
                        title="不计入渗透，可风干或晾干"
                    >
                        {{ stateLabels[moodState] }}
                    </span>
                    <CycleControl
                        v-else
                        v-model="moodState"
                        :class="moodState"
                        :label="label + ' ' + (index + 1) + ' 状态'"
                        :options="stateOptions"
                    />
                    <CycleControl
                        v-model="aspect"
                        class="aspect-toggle"
                        :label="label + ' ' + (index + 1) + ' 面向'"
                        :options="moodAspects"
                    />
                </div>
            </div>
            <textarea
                v-model="text"
                class="slot-text"
                :aria-invalid="textLength > moodTextLimit"
                data-field="text"
                :aria-label="label + ' ' + (index + 1) + ' 心境词条'"
                placeholder="用一句话写下心境，最多 50 字"
            />
            <small
                v-if="textLength >= moodTextLimit"
                :class="{ error: textLength > moodTextLimit }"
                role="status"
            >
                {{ textLength }} / {{ moodTextLimit }} 字{{
                    textLength > moodTextLimit ? "，请缩短心境" : ""
                }}
            </small>
        </div>
    </div>
</template>

<style scoped>
.slot {
    --field-outline: var(--slot-ink);
    position: relative;
    isolation: isolate;
    overflow: hidden;
    min-width: 0;
    padding: 12px 16px 14px;
    border: 1px solid var(--slot-rule);
    background: var(--slot-surface);
    color: var(--slot-ink);
}

.slot-number {
    position: absolute;
    z-index: -1;
    left: -5px;
    bottom: -20px;
    font: 700 144px/1 var(--serif);
    font-variant-numeric: tabular-nums;
    opacity: 0.12;
    pointer-events: none;
}

.slot-head {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-bottom: 8px;
    border-bottom: 1px solid transparent;
}

.resurfaced {
    font-size: 12px;
    white-space: nowrap;
}

.slot-head::after {
    content: "";
    position: absolute;
    inset-inline: 0;
    bottom: -1px;
    height: 1px;
    background: var(--slot-rule);
    pointer-events: none;
}

.slot-head[data-state="1"]::after,
.slot-head[data-state="3"]::after,
.slot-head[data-state="2"]::after {
    bottom: -7px;
    height: 14px;
    mask: var(--wave-primary);
    animation: var(--wave-animation);
}

.slot-head[data-state="2"]::after {
    mask: var(--wave-primary), var(--wave-secondary);
}

.slot-alias,
.slot-text {
    min-width: 0;
    padding: 5px 7px;
    border: 1px solid transparent;
    background: transparent;
}

.slot-alias {
    font: 700 16px/1.4 var(--serif);
}

.aspect-buttons {
    display: flex;
    flex: none;
    gap: 3px;
}

.aspect-buttons > button {
    white-space: nowrap;
    min-height: 28px;
    padding-inline: 8px;
    padding: 4px 6px;
    border-color: var(--slot-rule);
    background: var(--slot-surface);
    font-size: 12px;
}

.aspect-buttons > .aspect-toggle {
    background: var(--slot-ink);
    color: var(--slot-surface);
}

.aspect-buttons > button:hover {
    border-color: var(--slot-ink);
}

.slot :focus-visible {
    outline-color: var(--slot-ink);
}

.slot-text {
    display: block;
    margin-top: 6px;
    resize: none;
}

.slot-alias::placeholder,
.slot-text::placeholder {
    color: var(--slot-muted);
}

.resolved {
    color: var(--slot-muted);
    font-size: 13px;
}
</style>
