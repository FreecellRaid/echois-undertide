<script setup lang="ts">
import { computed } from "vue";
import NumberInput from "../../shared/NumberInput.vue";
import { usePanelView } from "../../../composables/panel.ts";
const { gm, busy, progress, changeProgress } = usePanelView();
const tick = computed(() => progress.value.dreamPointer);
const phase = computed(
    () => ["涟漪", "退潮", "倒灌", "沉没"][Math.min(3, Math.floor(tick.value / 3))],
);
</script>
<template>
    <div class="clockface">
        <svg viewBox="0 0 132 132" aria-hidden="true">
            <circle cx="66" cy="66" r="63" fill="#514591" stroke="#302362" stroke-width="3" />
            <circle cx="66" cy="66" r="58" fill="#fff5ec" stroke="#bcb7f5" stroke-width="3" />
            <g v-for="n in 12" :key="n" :transform="'rotate(' + n * 30 + ' 66 66)'">
                <path d="M66 11v5" stroke="#352568" stroke-width="2" />
                <text
                    :transform="'rotate(' + -n * 30 + ' 66 24)'"
                    x="66"
                    y="27"
                    text-anchor="middle"
                    fill="#483670"
                    font-size="10"
                >
                    {{ n }}
                </text>
            </g>
            <path d="M66 66V31" stroke="#8778b5" stroke-width="2" />
            <g :transform="'rotate(' + (tick % 12) * 30 + ' 66 66)'">
                <path d="M66 76V36" stroke="#d04185" stroke-width="4" />
                <path d="M60 41l6-11 6 11z" fill="#d04185" />
            </g>
            <circle cx="66" cy="66" r="4" fill="#43337c" />
        </svg>
        <b>{{ String(tick % 24).padStart(2, "0") }}:00 · {{ phase }}</b>
        <div>
            指针
            <NumberInput
                v-if="gm"
                :min="0"
                :model-value="tick"
                :disabled="busy"
                @update:model-value="changeProgress('dreamPointer', $event)"
            /><span v-else>{{ tick }}</span>
        </div>
    </div>
</template>
<style scoped>
.clockface {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 5px;
    flex: 1;
    min-height: 0;
    padding: 8px;
    background: linear-gradient(#d3c9ff, #ffeaf6);
    box-shadow: var(--well);
}
svg {
    flex: 1;
    width: 100%;
    min-height: 0;
    filter: drop-shadow(2px 3px #b5a1da);
}
b {
    font:
        16px Silkscreen,
        var(--serif);
}
.clockface div {
    display: flex;
    align-items: center;
    gap: 8px;
}
</style>
