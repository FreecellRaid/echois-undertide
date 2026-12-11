<script setup lang="ts">
import { computed } from "vue";
import { Book2Icon } from "@solar-icons/vue/bold-duotone/book-2";
import { shorten, type Aspect, type Slot } from "../model";

const props = defineProps<{
    slot: Slot;
    index: number;
    label: string;
    detail: { alias: string; error: string };
    checked: boolean;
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
const aspects: Aspect[] = ["亮", "暗"];

function updateAlias(event: Event) {
    if ((event as InputEvent).isComposing) return;
    const input = event.target as HTMLInputElement;
    input.value = shorten(input.value);
    emit("edit", { alias: input.value });
}
</script>

<template>
    <div class="slot" :data-aspect="slot.aspect">
        <span class="slot-number" aria-hidden="true">{{
            String(index + 1).padStart(2, "0")
        }}</span>
        <div class="slot-content">
            <div class="slot-head">
                <input
                    class="slot-alias"
                    :value="slot.alias"
                    data-field="alias"
                    :aria-label="label + ' ' + (index + 1) + ' 别名，最多 8 字'"
                    :placeholder="detail.alias || '点击修改别名'"
                    @input="updateAlias"
                    @compositionend="updateAlias"
                />
                <div
                    class="aspect-buttons"
                    role="group"
                    :aria-label="label + ' ' + (index + 1) + ' 面向'"
                >
                    <button
                        type="button"
                        data-action="choose"
                        :disabled="!canChoose"
                        @click="emit('choose', $event)"
                    >
                        <Book2Icon aria-hidden="true" />
                    </button>
                    <button
                        v-for="aspect in aspects"
                        :key="aspect"
                        type="button"
                        :aria-pressed="slot.aspect === aspect"
                        @click="
                            slot.aspect !== aspect && emit('edit', { aspect })
                        "
                    >
                        {{ aspect }}面
                    </button>
                </div>
            </div>
            <div class="slot-text-field">
                <textarea
                    v-model="text"
                    class="slot-text"
                    maxlength="500"
                    data-field="text"
                    :aria-label="label + ' ' + (index + 1) + ' 心境词条'"
                    placeholder="点击输入心境"
                />
            </div>
            <small
                v-if="detail.alias && slot.alias.trim() !== detail.alias"
                class="resolved"
                >落卡别名：{{ detail.alias }}</small
            >
            <div v-if="checked || slot.text.trim()" class="error">
                {{ detail.error }}
            </div>
        </div>
    </div>
</template>

<style scoped>
.slot {
    --slot-surface: #f6e9be;
    --slot-ink: #31291e;
    --slot-rule: #a79566;
    --slot-muted: #63553a;
    --slot-accent: #352c1e;
    --slot-accent-ink: #fff4d3;
    --slot-error: #8c2c25;
    position: relative;
    isolation: isolate;
    overflow: hidden;
    min-width: 0;
    padding: 12px 13px 14px 20px;
    border: 1px solid var(--slot-rule);
    background: var(--slot-surface);
    color: var(--slot-ink);
}

.slot[data-aspect="暗"] {
    color-scheme: dark;
    --slot-surface: #332f36;
    --slot-ink: #f4edf4;
    --slot-rule: #8c7d8e;
    --slot-muted: #ded0df;
    --slot-accent: #ead9e9;
    --slot-accent-ink: #322634;
    --slot-error: #ffc1b8;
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
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

.slot-head {
    padding-bottom: 8px;
    border-bottom: 1px solid var(--slot-rule);
}

.slot-alias {
    min-width: 0;
    padding: 5px 2px;
    border: 0;
    background: transparent;
    font: 700 16px/1.4 var(--serif);
}

.aspect-buttons {
    display: flex;
    flex: none;
    gap: 3px;
}

.slot button {
    white-space: nowrap;
    min-height: 28px;
    padding-inline: 8px;
    padding: 4px 6px;
    border-color: var(--slot-rule);
    background: var(--slot-surface);
    font-size: 12px;
}

.slot button[aria-pressed="true"] {
    border-color: var(--slot-accent);
    background: var(--slot-accent);
    color: var(--slot-accent-ink);
    font-weight: 650;
}

.slot button:hover {
    border-color: var(--slot-ink);
    box-shadow: 1px 1px 0 var(--slot-ink);
}

.slot :focus-visible {
    outline-color: var(--slot-ink);
}

.slot-text-field {
    display: flex;
    align-items: center;
    margin-top: 8px;
    padding: 3px;
    border: 1px solid var(--slot-rule);
    border-radius: 2px;
    background: color-mix(in srgb, var(--slot-surface) 60%, transparent);
}

.slot-text {
    min-width: 0;
    padding: 5px 7px;
    border: 0;
    background: transparent;
}

.slot-text-field button {
    flex: none;
    margin-left: 3px;
}

.slot-alias::placeholder,
.resolved {
    color: var(--slot-muted);
}

.error {
    color: var(--slot-error);
}
</style>
