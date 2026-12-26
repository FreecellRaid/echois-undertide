<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };
import { orbit } from '../config.ts';

defineProps<{ count: number }>();
</script>
<template>
    <div
        class="meter"
        role="progressbar"
        :aria-label="labels.infiltration"
        aria-valuemin="0"
        aria-valuemax="3"
        :aria-valuenow="Math.min(count, 3)"
    >
        <span>{{ count }} / 3</span>
        <svg viewBox="0 0 606 16" aria-hidden="true">
            <g
                v-for="i in 3"
                :key="i"
                :transform="'translate(' + (i - 1) * 200 + ' 0)'"
                :class="{ full: i <= count }"
            >
                <path d="M3 8 Q48 3 103 8 T198 8" fill="none" stroke="currentColor" />
                <path d="M198 8l5 -6 5 6 -5 6z" fill="currentColor" />
            </g>
        </svg>
        <span>{{ labels.infiltration }}</span>
    </div>
</template>
<style scoped>
.meter {
    position: absolute;
    bottom: var(--footer-bottom);
    height: var(--footer-height);
    left: calc(var(--extra-left) + var(--scene-left) + v-bind("orbit.centerX + 'px'"));
    transform: translateX(-50%);
    width: 740px;
    display: grid;
    grid-template-columns: 54px 1fr 54px;
    align-items: center;
    gap: 16px;
    pointer-events: none;
    color: #fff0c7;
    font-size: 16px;
    letter-spacing: 0.15em;
    text-shadow: 0 1px 4px #12181d;
    white-space: nowrap;
}
span:last-child {
    text-align: right;
}
svg {
    width: 100%;
    min-width: 0;
    overflow: visible;
    color: #ffedbf80;
}
.full {
    color: #ff8779;
    filter: drop-shadow(0 0 5px #fa365e);
}
</style>
