<script setup lang="ts">
import { computed } from "vue";
import { DiceIcon } from "@solar-icons/vue/bold-duotone/dice";
import { PenIcon } from "@solar-icons/vue/bold-duotone/pen";
import { ReplyIcon } from "@solar-icons/vue/bold-duotone/reply";
import {
    count,
    type Preset,
    zones,
    type evaluate,
    type Slot,
    type Zone,
} from "../model";
import MoodSlot from "./MoodSlot.vue";

const props = defineProps<{
    zone: Zone;
    preset: Preset;
    hasMoods: boolean;
    hasKeywords: boolean;
    slots: Slot[];
    result: ReturnType<typeof evaluate>;
    checked: boolean;
    canUndo: boolean;
}>();
const emit = defineEmits<{
    edit: [index: number, change: Partial<Slot>];
    choose: [index: number, event: MouseEvent];
    redraw: [keywordOnly: boolean];
    undo: [];
}>();
const usedGrowth = computed(
    () =>
        props.slots.filter((slot) => slot.text.trim() || slot.alias.trim())
            .length,
);
const unbalanced = computed(() => {
    const { filled, lights } = props.result;
    return (
        filled === count(props.preset, "pool") &&
        Math.abs(2 * lights - filled) > props.preset.maxAspectDifference
    );
});
</script>

<template>
    <section :id="zone">
        <h2>{{ zones[zone] }}</h2>
        <div class="subtitle">
            <output v-if="zone === 'pool'"
                >已填 {{ result.filled }} / {{ count(preset, zone) }}　亮
                {{ result.lights }} · 暗
                {{ result.filled - result.lights }}</output
            >
            <output v-else
                >已用 {{ usedGrowth }} / {{ count(preset, zone) }}</output
            >
            <div class="actions">
                <button v-if="canUndo" data-action="undo" @click="emit('undo')">
                    <ReplyIcon aria-hidden="true" />撤销重抽
                </button>
                <button
                    data-action="preset"
                    :disabled="!hasMoods"
                    @click="emit('redraw', false)"
                >
                    <DiceIcon aria-hidden="true" />随机抽取心境
                </button>
                <button
                    data-action="keyword"
                    :disabled="!hasKeywords"
                    @click="emit('redraw', true)"
                >
                    <PenIcon aria-hidden="true" />随机抽取关键词
                </button>
            </div>
        </div>
        <p v-if="zone === 'pool' && unbalanced" class="balance error">
            亮暗差超过 {{ preset.maxAspectDifference }}，请调整面向。
        </p>
        <div class="slots">
            <MoodSlot
                v-for="(slot, index) in slots"
                :key="index"
                :slot="slot"
                :index="index"
                :label="zones[zone]"
                :detail="result.details[zone][index]"
                :checked="checked"
                :can-choose="hasMoods"
                @edit="emit('edit', index, $event)"
                @choose="emit('choose', index, $event)"
            />
        </div>
    </section>
</template>

<style scoped>
.subtitle {
    display: flex;
    align-items: center;
}
.actions {
    margin-left: auto;
}
</style>
