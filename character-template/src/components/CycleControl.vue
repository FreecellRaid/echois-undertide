<script setup lang="ts" generic="T extends string | number">
import { computed } from "vue";

const props = defineProps<{
    label: string;
    options: readonly {
        value: T;
        label: string;
        attrs?: Record<string, string>;
    }[];
}>();
const model = defineModel<T>({ required: true });
const index = computed(() =>
    props.options.findIndex((option) => option.value === model.value),
);
const current = computed(() => props.options[Math.max(0, index.value)]);
const next = computed(
    () => props.options[(index.value + 1) % props.options.length],
);
</script>

<template>
    <button
        v-if="current && next"
        v-bind="current.attrs"
        class="cycle-control"
        type="button"
        :aria-label="`${label}，当前${current.label}，切换到${next.label}`"
        :title="`${current.label} → ${next.label}`"
        @click="model = next.value"
    >
        {{ current.label }}
    </button>
</template>

<style scoped>
.cycle-control {
    min-width: 42px;
    padding: 4px 6px;
    border-color: var(--slot-rule, var(--rule));
    background: var(--slot-surface, var(--sheet));
    color: var(--slot-ink, var(--ink));
    font-size: 12px;
    white-space: nowrap;
}
.cycle-control:hover {
    border-color: var(--slot-ink, var(--ink));
}
.cycle-control:active {
    transform: none;
}
.cycle-control:focus-visible {
    outline-color: var(--slot-ink, var(--ink));
}
</style>
