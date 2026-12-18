<script setup lang="ts">
import {
    NumberFieldRoot,
    NumberFieldInput,
    NumberFieldDecrement,
    NumberFieldIncrement,
} from 'reka-ui';
import labels from '../../resources/labels.json' with { type: 'json' };

const props = defineProps<{
    id?: string;
    modelValue: number;
    min?: number;
    max?: number;
    disabled?: boolean;
}>();
const emit = defineEmits<{ 'update:modelValue': [value: number] }>();

function update(value: number | undefined) {
    if (value !== undefined && value !== props.modelValue) emit('update:modelValue', value);
}

// 空白提交时保留原值，避免误清房间进度。
function restoreEmpty(event: Event) {
    const input = event.target;
    if (input instanceof HTMLInputElement && !input.value.trim())
        input.value = String(props.modelValue);
}
</script>

<template>
    <NumberFieldRoot
        class="number-input"
        :id="id"
        :model-value="modelValue"
        :min="min"
        :max="max"
        :disabled="disabled"
        :format-options="{ useGrouping: false, maximumFractionDigits: 0 }"
        disable-wheel-change
        keep-value-on-unparsable-input
        @update:model-value="update"
        @blur.capture="restoreEmpty"
        @keydown.enter.capture="restoreEmpty"
    >
        <NumberFieldDecrement :aria-label="labels.decrease">−</NumberFieldDecrement>
        <NumberFieldInput />
        <NumberFieldIncrement :aria-label="labels.increase">+</NumberFieldIncrement>
    </NumberFieldRoot>
</template>

<style scoped>
.number-input {
    display: inline-grid;
    grid-template-columns: 1fr minmax(0, 1.8fr) 1fr;
    width: 5.6em;
    flex: none;
    align-items: stretch;
}
.number-input:focus-within {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
}
.number-input input {
    text-align: center;
    font-variant-numeric: tabular-nums;
    width: 100%;
    border: 0;
    background: transparent;
    padding: 0;
    outline: none;
}
.number-input button {
    visibility: hidden;
    font-family: system-ui, sans-serif;
    line-height: 1;
}
.number-input:not([data-disabled]):is(:hover, :focus-within) button {
    visibility: visible;
}
.number-input button:enabled:hover {
    background: color-mix(in srgb, var(--accent) 14%, transparent);
}
</style>
