<script setup lang="ts">
import { computed } from 'vue';
import type { Mood } from '../../../types/models.ts';
import WaveRing from './WaveRing.vue';
import { scatterBubbles, bubbleStyle } from './geometry.ts';
import { describe } from './interaction.ts';
const props = defineProps<{ moods: Mood[]; selected: string[] }>();
const emit = defineEmits<{ hover: [text: string | null]; choose: [m: Mood, event: MouseEvent] }>();
const bubbles = computed(() =>
    scatterBubbles(props.moods.filter((m) => m.region === 'growth')).map((m) => ({
        ...m,
        drift: bubbleStyle(m.text || m.alias),
    })),
);
</script>
<template>
    <button
        v-for="m in bubbles"
        :key="m.alias"
        class="bubble"
        :aria-label="describe(m)"
        :aria-pressed="selected.includes(m.alias)"
        :class="{ hollow: m.state }"
        :style="{ left: m.x + 'px', top: `calc(${m.y}px + (100% - 900px) * 0.2)`, ...m.drift }"
        @mouseenter="emit('hover', describe(m))"
        @mouseleave="emit('hover', null)"
        @focus="emit('hover', describe(m))"
        @blur="emit('hover', null)"
        @click="emit('choose', m, $event)"
    >
        <WaveRing :wet="m.state === 1" />
        {{ selected.includes(m.alias) ? '' : m.alias }}
    </button>
</template>
<style scoped>
button {
    position: absolute;
    display: grid;
    place-items: center;
    color: #11282c;
}
.bubble {
    z-index: 6;
    width: 84px;
    height: 84px;
    margin: -42px;
    color: var(--bubble-color);
    text-shadow:
        0 1px 4px #061c24,
        0 0 10px #061c24;
    font-size: var(--bubble-font);
    font-weight: bold;
    animation: bubble var(--period) infinite ease-in-out;
    animation-delay: var(--lag);
}
.bubble svg {
    filter: drop-shadow(0 1px 2px #0a263e77);
}
.bubble[aria-pressed='true'] svg,
.bubble:hover svg {
    color: #ffcf57;
    filter: drop-shadow(0 0 4px #ffe7a2);
}
@keyframes bubble {
    25% {
        translate: var(--x1) var(--y1);
    }
    50% {
        translate: var(--x2) var(--y2);
    }
    75% {
        translate: var(--x3) var(--y3);
    }
}
.bubble:is(:hover, :focus-visible) {
    animation-play-state: paused;
}
</style>
