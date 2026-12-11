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
                    <ReplyIcon aria-hidden="true" />撤销抽取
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
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    margin: 10px 0 5px auto;
}
.slots {
    display: grid;
    gap: 12px;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 275px), 1fr));
}
output {
    font-variant-numeric: tabular-nums;
    font-weight: 600;
}
@media (max-width: 480px) {
    .actions {
        gap: 5px;
    }
    .actions button {
        font-size: 14px;
        padding-inline: 8px;
    }
}
</style>
