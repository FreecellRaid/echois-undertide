<script setup lang="ts">
import { growthConfig } from '../config.ts';
import { waveRing } from './geometry.ts';
const { mainWave, wetWave } = growthConfig;
defineProps({ wet: Boolean });
const primary = waveRing(mainWave.amplitude, mainWave.frequency);
const secondary = waveRing(wetWave.amplitude, wetWave.frequency);
</script>
<template>
    <svg class="ring" viewBox="0 0 100 100" fill="none" stroke="currentColor" aria-hidden="true">
        <path
            :d="primary"
            :stroke-width="mainWave.strokeWidth"
            :style="{ animationDuration: mainWave.period + 's' }"
        />
        <path
            v-if="wet"
            :d="secondary"
            :stroke-width="wetWave.strokeWidth"
            :style="{ animationDuration: wetWave.period + 's' }"
        />
    </svg>
</template>
<style scoped>
.ring {
    position: absolute;
    width: var(--diameter);
    height: var(--diameter);
    overflow: visible;
    pointer-events: none;
}
path {
    transform-origin: 50% 50%;
    animation: orbit linear infinite;
    animation-delay: var(--lag);
}
path + path {
    animation-direction: reverse;

    opacity: 0.84;
}
@keyframes orbit {
    to {
        transform: rotate(360deg);
    }
}
</style>
