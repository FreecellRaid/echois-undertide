<script setup lang="ts">
import { computed } from "vue";
import Icon from "../Icon.vue";
import {
    count,
    preset,
    zones,
    type evaluate,
    type Slot,
    type Zone,
} from "../model";
import MoodSlot from "./MoodSlot.vue";

const props = defineProps<{
    zone: Zone;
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
        filled === count("pool") &&
        Math.abs(2 * lights - filled) > preset.maxAspectDifference
    );
});
</script>

<template>
    <section :id="zone">
        <h2>{{ zones[zone] }}</h2>
        <output v-if="zone === 'pool'"
            >已填 {{ result.filled }} / {{ count(zone) }}　亮
            {{ result.lights }} · 暗 {{ result.filled - result.lights }}</output
        >
        <output v-else>已用 {{ usedGrowth }} / {{ count(zone) }}</output>
        <div class="actions">
            <button data-action="preset" @click="emit('redraw', false)">
                <Icon name="preset" />重抽全部心境
            </button>
            <button data-action="keyword" @click="emit('redraw', true)">
                <Icon name="keyword" />重抽全部关键词
            </button>
            <button v-if="canUndo" data-action="undo" @click="emit('undo')">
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
            <MoodSlot
                v-for="(slot, index) in slots"
                :key="index"
                :slot="slot"
                :index="index"
                :label="zones[zone]"
                :detail="result.details[zone][index]"
                :checked="checked"
                @edit="emit('edit', index, $event)"
                @choose="emit('choose', index, $event)"
            />
        </div>
    </section>
</template>
