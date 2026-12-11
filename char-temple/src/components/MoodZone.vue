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
</script>

<template>
    <section :class="`anchor-${zone}`">
        <h2>{{ zones[zone] }}</h2>
        <div class="subtitle">
            <output v-if="zone === 'pool'">
                <span
                    >已填 {{ result.filled }} / {{ count(preset, zone) }}</span
                >
                <span
                    >亮 {{ result.lights }} · 暗
                    {{ result.filled - result.lights }}</span
                >
            </output>
            <output v-else
                >已填 {{ usedGrowth }} / {{ count(preset, zone) }}</output
            >
            <div class="actions">
                <button v-if="canUndo" data-action="undo" @click="emit('undo')">
                    <ReplyIcon aria-hidden="true" />撤销抽取
                </button>
                <button
                    data-action="preset"
                    :disabled="!hasMoods"
                    @click="emit('redraw', false)"
                >
                    <DiceIcon aria-hidden="true" />抽取心境
                </button>
                <button
                    data-action="keyword"
                    :disabled="!hasKeywords"
                    @click="emit('redraw', true)"
                >
                    <PenIcon aria-hidden="true" />抽取关键词
                </button>
            </div>
        </div>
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
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px 16px;
    margin-bottom: 10px;
}
.actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    min-width: 0;
    max-width: 100%;
    margin-left: auto;
}
.slots {
    display: grid;
    gap: 12px;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 275px), 1fr));
}
output {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 10px;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
}
@media (max-width: 600px) {
    .subtitle {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
    }
    .actions {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 88px), 1fr));
        gap: 6px;
        margin-left: 0;
    }
    .actions button {
        min-width: 0;
        min-height: 40px;
        gap: 4px;
        padding-inline: 5px;
        font-size: 13px;
        line-height: 1.3;
    }
    .actions button svg {
        width: 15px;
        height: 15px;
    }
}
</style>
