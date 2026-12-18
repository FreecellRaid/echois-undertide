<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import type { Fragment } from '../../../types/models.ts';
import { crackConfig } from '../config.ts';
import { scatterCracks, crack } from './geometry.ts';
import SceneHint from './SceneHint.vue';
const props = defineProps<{ records: Fragment[]; hidden: boolean }>();
const pinned = ref<number | null>(null);
defineExpose({
    clear() {
        pinned.value = null;
    },
});
const crackHover = ref<number | null>(null);
const activeCrack = computed(() =>
    cracks.value.find((f) => f.index === (crackHover.value ?? pinned.value)),
);
const cracks = computed(() =>
    scatterCracks(props.records).map((f) => ({
        ...f,
        // Keep the seeded edge and inset stable when the viewport changes.
        top:
            f.edge === 1
                ? f.y + 'px'
                : f.edge === 3
                  ? `calc(100% + ${f.y - 900}px)`
                  : (f.y / 900) * 100 + '%',
        d: crack(f.description, 'extraLength' in f ? f.extraLength : 0, f.edge === 0),
    })),
);
watch(
    () => props.records,
    (rows, old) => {
        if (
            pinned.value !== null &&
            rows[pinned.value]?.description !== old[pinned.value]?.description
        )
            pinned.value = null;
    },
);
</script>
<template>
    <button
        v-for="f in cracks"
        :key="f.index"
        class="crack"
        :style="{
            left: f.edge === 0 ? 'calc(0px - var(--scene-left) - var(--extra-left))' : f.x + 'px',
            top: f.top,
            transform: 'rotate(' + f.angle + 'deg) scale(' + crackConfig.scale + ')',
        }"
        :aria-label="f.description"
        @mouseenter="crackHover = f.index"
        @mouseleave="crackHover = null"
        @focus="crackHover = f.index"
        @blur="crackHover = null"
        :aria-pressed="pinned === f.index"
        @click="pinned = pinned === f.index ? null : f.index"
    >
        <svg aria-hidden="true">
            <path :d="f.d" fill="currentColor" stroke="transparent" stroke-width="15" />
        </svg>
    </button>
    <SceneHint v-if="activeCrack && !hidden" inverse>{{ activeCrack.description }}</SceneHint>
</template>
<style scoped>
button {
    position: absolute;
    display: grid;
    place-items: center;
}
.crack {
    width: 1px;
    height: 1px;
    transform-origin: 0 0;
    color: var(--paper);
    pointer-events: none;
    transition: color 0.2s;
}
.crack svg {
    position: absolute;
    left: 0;
    top: 0;
    width: 1px;
    height: 1px;
    overflow: visible;
    transform-origin: 0 0;
    animation: split 0.7s ease-out;
}
.crack path {
    pointer-events: visiblePainted;
    filter: var(--crack-shadow, none);
}
@keyframes split {
    from {
        scale: 0.15;
    }
}
.crack:is(:hover, :focus-visible, [aria-pressed='true']) {
    color: var(--inverse);
    filter: drop-shadow(0 0 3px var(--paper));
}
</style>
