<script setup>
import { 成长圈 } from '../scene.config.js';
import { waveRing } from './geometry.js';
const { 主波, 湿波 } = 成长圈;
defineProps({ wet: Boolean });
const primary = waveRing(主波.振幅, 主波.波数);
const secondary = waveRing(湿波.振幅, 湿波.波数);
</script>
<template>
    <svg class="ring" viewBox="0 0 100 100" fill="none" stroke="currentColor" aria-hidden="true">
        <path
            :d="primary"
            :stroke-width="主波.线宽"
            :style="{ animationDuration: 主波.周期 + 's' }"
        />
        <path
            v-if="wet"
            :d="secondary"
            :stroke-width="湿波.线宽"
            :style="{ animationDuration: 湿波.周期 + 's' }"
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
