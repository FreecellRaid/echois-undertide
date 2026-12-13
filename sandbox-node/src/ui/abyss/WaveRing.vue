<script setup>
import { waveRing } from './geometry.js';
defineProps({ wet: Boolean });
const primary = waveRing(2.4, 5);
const secondary = waveRing(4.4, 8);
</script>
<template>
    <svg class="ring" viewBox="0 0 100 100" fill="none" stroke="currentColor" aria-hidden="true">
        <path :d="primary" />
        <path v-if="wet" :d="secondary" />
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
    animation: orbit 21s linear infinite;
    animation-delay: var(--lag);
    stroke-width: 1.6;
}
path + path {
    animation-duration: 15s;
    animation-direction: reverse;
    stroke-width: 1.2;
    opacity: 0.84;
}
@keyframes orbit {
    to {
        transform: rotate(360deg);
    }
}
</style>
