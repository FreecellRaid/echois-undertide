<script setup>
import {
    portraitConfig,
    lightConfig,
    fishConfig,
    growthConfig,
    orbit,
    bottomTrack,
    crackConfig,
} from '../config.ts';
import { computed, toRef, ref, onMounted, onBeforeUnmount, watch } from 'vue';
import { usePanelView } from '../../../panelView.js';
import {
    fishPaint,
    fishShape,
    position,
    crack,
    scatterCracks,
    scatterBubbles,
    bubbleStyle,
    bottomPoint,
} from './geometry.js';
import DreamStage from '../infiltration/DreamStage.vue';
import SceneHint from './SceneHint.vue';
import WaveRing from './WaveRing.vue';
import { useLight } from './useLight.js';
import { paintSea, lightWater, swim } from './ocean.js';
import Silhouette from './Silhouette.vue';
const props = defineProps({
    card: Object,
    settings: Boolean,
    dreaming: Boolean,
    portraits: Object,
    speed: Number,
    light: Number,
});
const { current, gender, source } = props.portraits;
const card = toRef(props, 'card');
const { selected: selection, toggleMood, canAct, busy, progress, wet: chosenWet } = usePanelView();
const selected = computed(() => (props.settings ? [] : selection.value));
const wet = computed(() => (props.settings ? [] : chosenWet.value));
const sea = ref(),
    rays = ref(),
    foreground = ref(),
    hover = ref(null),
    pinned = ref(null);
const sourceX = computed(
    () =>
        710 +
        portraitConfig.offsetX +
        (Number(current.value.offsetX) || 0) +
        lightConfig.sourceOffsetX,
);
const { available, tilt, toggle, failed, step } = useLight(sea, sourceX);
const crackHover = ref(null);
const activeCrack = computed(() =>
    cracks.value.find((f) => f.index === (crackHover.value ?? pinned.value)),
);
const hint = computed(() => hover.value || activeCrack.value?.description);
const fish = computed(() =>
    (card.value?.moods ?? [])
        .filter((m) => m.region === 'pool')
        .map((m) => ({ ...m, ...fishShape(m.text || m.alias) })),
);
const bubbles = computed(() =>
    scatterBubbles((card.value?.moods ?? []).filter((m) => m.region === 'growth')).map((m) => ({
        ...m,
        drift: bubbleStyle(m.text || m.alias),
    })),
);
const cracks = computed(() =>
    scatterCracks(card.value?.fragments ?? []).map((f) => ({
        ...f,
        d: crack(f.description, f.extraLength),
    })),
);
const drafts = new Map();
watch(
    () => [card.value?.name, props.dreaming],
    ([name, active]) => {
        if (name && !active && !props.settings) drafts.delete(name);
        if (active) hover.value = crackHover.value = pinned.value = null;
    },
);
const sceneStyle = {
    '--diver-color': portraitConfig.silhouetteColor,
    '--sink-time': portraitConfig.floatDuration + 's',
    '--sink-start':
        'translateY(' +
        portraitConfig.floatRange[0] +
        'px) rotate(' +
        portraitConfig.rotation[0] +
        'deg)',
    '--sink-end':
        'translateY(' +
        portraitConfig.floatRange[1] +
        'px) rotate(' +
        portraitConfig.rotation[1] +
        'deg)',
    '--fish-font': fishConfig.fontSize + 'px',
    '--bubble-color': growthConfig.color,
    '--bubble-font': growthConfig.fontSize + 'px',
};
const portraitStyle = computed(() => {
    const row = current.value;
    const x = portraitConfig.offsetX + (Number(row.offsetX) || 0);
    const y = portraitConfig.offsetY + (Number(row.offsetY) || 0);
    const scale = portraitConfig.scale * (Number(row.scale) || 1);
    return { transform: 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')' };
});
let frame,
    off,
    time = 0,
    phase = 0.009,
    floorTime = 0,
    last = 0;
const nodes = new Map(),
    locations = new Map();
function tick(now) {
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    time += dt;
    if (!hover.value) {
        phase += (dt * props.speed) / orbit.period;
        floorTime += dt * props.speed;
    }

    const resting = fish.value.filter((m) => m.state === 2);
    let floor = 0;
    fish.value.forEach((m, i) => {
        const node = nodes.get(m.alias);
        if (!node) return;
        const sinking = m.state === 2;
        const point = sinking
            ? bottomPoint(
                  0.13 + floorTime / bottomTrack.period + floor++ / resting.length,
                  floorTime,
                  m.speed,
              )
            : position(phase + i / fish.value.length, fish.value.length);
        const previous = locations.get(m.alias) ?? point;
        const ease = 1 - Math.exp(-dt * 3);
        const x = previous.x + (point.x - previous.x) * ease,
            y = previous.y + (point.y - previous.y) * ease;
        locations.set(m.alias, { x, y });
        const bob = sinking ? 0 : Math.sin(time * m.speed * 0.56 + i) * fishConfig.bob;
        node.style.transform =
            'translate(' + (x - 73) + 'px,' + (y - 40 + bob) + 'px) scale(' + m.size + ')';
        node.style.setProperty('--dir', point.direction);
        node.classList.toggle('near', point.front && !sinking);
    });
    const ctx = rays.value.getContext('2d');
    lightWater(
        ctx,
        sourceX.value,
        props.dreaming ? 0 : step(dt),
        time,
        props.light,
        Number(progress.value.dreamPointer) || 0,
    );
    if (!props.dreaming)
        swim(ctx, foreground.value.getContext('2d'), phase, fish.value.length, time);
    frame = requestAnimationFrame(tick);
}
function repaint() {
    paintSea(sea.value, Number(progress.value.dreamDepth) || 0);
}
watch(
    () => progress.value.dreamDepth,
    () => {
        if (sea.value) repaint();
    },
);
watch(
    () => card.value?.name,
    () => {
        hover.value = crackHover.value = pinned.value = null;
        locations.clear();
    },
);
onMounted(() => {
    repaint();
    function visible(show) {
        cancelAnimationFrame(frame);
        if (show) frame = requestAnimationFrame(tick);
    }
    off = window.EI.onVisible(visible);
    visible(window.EI.visible !== false);
});
onBeforeUnmount(() => {
    cancelAnimationFrame(frame);
    off?.();
});
async function choose(m, click) {
    if (props.settings || !canAct.value || busy.value) return;
    if (m.state !== 2 || selected.value.includes(m.alias)) {
        const start = click.currentTarget.getBoundingClientRect();
        const adding = !selected.value.includes(m.alias);
        await toggleMood(m.alias);
        if (
            !adding ||
            !selected.value.includes(m.alias) ||
            matchMedia('(prefers-reduced-motion: reduce)').matches
        )
            return;
        const label = document.querySelector('.journal .pick:last-child strong');
        if (!label) return;
        const end = label.getBoundingClientRect();
        const float = label.cloneNode(true);
        Object.assign(float.style, {
            position: 'fixed',
            pointerEvents: 'none',
            top: end.y + 'px',
            left: end.x + 'px',
            fontSize: end.height * 0.76 + 'px',
        });
        document.body.append(float);
        const dx = start.x + start.width / 2 - end.x - end.width / 2,
            dy = start.y + start.height / 2 - end.y - end.height / 2;
        float
            .animate(
                [
                    { transform: 'translate(' + dx + 'px,' + dy + 'px)', color: '#fff3cf' },
                    { transform: 'none', opacity: 0 },
                ],
                { duration: 530, easing: 'ease-out' },
            )
            .finished.finally(() => float.remove());
    }
}
function describe(m) {
    return (
        m.alias +
        ' · ' +
        m.aspect +
        '面 · ' +
        ['干燥', '潮湿', '沉底', '潮湿 · 不计入渗透'][m.state] +
        '　' +
        m.text
    );
}
</script>
<template>
    <div class="sea" :class="{ altered: dreaming }" :style="sceneStyle" @click.self="pinned = null">
        <canvas ref="sea" width="1600" height="900"></canvas>
        <canvas ref="rays" width="1600" height="900"></canvas>
        <button
            v-if="available && !dreaming"
            class="tilt"
            :aria-pressed="tilt"
            :disabled="failed"
            @click="toggle"
        >
            {{ failed ? '触控移光' : tilt ? '关闭倾斜移光' : '倾斜移光' }}
        </button>
        <canvas ref="foreground" class="near-shoal" width="1600" height="900"></canvas>
        <div class="diver" :style="portraitStyle">
            <img v-if="source" :src="source" alt="" />
            <Silhouette v-else :gender="gender" />
        </div>
        <DreamStage
            v-if="dreaming"
            :key="card.name"
            :drafts="drafts"
            :offset="portraitStyle.transform"
        />
        <template v-else>
            <button
                v-for="f in cracks"
                :key="f.index"
                class="crack"
                :style="{
                    left: f.x + 'px',
                    top: f.y + 'px',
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
            <button
                v-for="m in fish"
                :key="m.alias"
                :ref="(el) => (el ? nodes.set(m.alias, el) : nodes.delete(m.alias))"
                class="fish"
                :class="{
                    marked: wet.includes(m.alias),
                }"
                :aria-label="describe(m)"
                :aria-pressed="selected.includes(m.alias)"
                :style="{ '--pulse': m.speed + 's' }"
                @mouseenter="hover = describe(m)"
                @mouseleave="hover = null"
                @focus="hover = describe(m)"
                @blur="hover = null"
                @click="choose(m, $event)"
            >
                <svg viewBox="0 0 146 80" :style="fishPaint(m)">
                    <path class="tail" :d="m.tail" />
                    <path :d="m.body" />
                </svg>
                <span v-if="!selected.includes(m.alias)">{{ m.alias }}</span>
            </button>
            <button
                v-for="m in bubbles"
                :key="m.alias"
                class="bubble"
                :aria-label="describe(m)"
                :aria-pressed="selected.includes(m.alias)"
                :class="{ hollow: m.state }"
                :style="{ left: m.x + 'px', top: m.y + 'px', ...m.drift }"
                @mouseenter="hover = describe(m)"
                @mouseleave="hover = null"
                @focus="hover = describe(m)"
                @blur="hover = null"
                @click="choose(m, $event)"
            >
                <WaveRing :wet="m.state === 1" />
                {{ selected.includes(m.alias) ? '' : m.alias }}
            </button>
            <SceneHint v-if="hint" :inverse="!!activeCrack && !hover">{{ hint }}</SceneHint>
        </template>
    </div>
</template>

<style scoped>
.altered canvas {
    filter: grayscale(0.88) hue-rotate(142deg) contrast(1.4);
}
.altered .near-shoal {
    visibility: hidden;
}
.altered .diver {
    filter: invert(1) drop-shadow(-4px 0 5px #f9517366) drop-shadow(4px 0 6px #65ffff55);
}
.diver,
canvas {
    transition: filter 1.1s;
}

.sea {
    width: 1120px;
    height: 900px;
    position: relative;
    isolation: isolate;
}
.sea canvas,
.diver {
    position: absolute;
    inset: 0;
    pointer-events: none;
}
.sea canvas {
    left: -150px;
}
.sea canvas + canvas {
    mask-image: linear-gradient(90deg, transparent 4%, black 16%, black 74%, transparent 91%);
}
.diver {
    z-index: 3;
    margin: auto;
    width: 265px;
    height: 375px;
    color: var(--diver-color);
    filter: drop-shadow(1px -2px 5px #b6e4dc33);
}
.diver > * {
    width: 100%;
    height: 100%;
    object-fit: contain;
    animation: sink var(--sink-time) ease-in-out infinite alternate;
}
@keyframes sink {
    from {
        transform: var(--sink-start);
    }
    to {
        transform: var(--sink-end);
    }
}
.sea button {
    position: absolute;
    display: grid;
    place-items: center;
    color: #11282c;
}
.sea .fish {
    z-index: 1;
}
.sea .near-shoal {
    z-index: 4;
}
.sea .fish.near {
    z-index: 5;
}
.fish {
    width: 146px;
    height: 80px;
    left: 0;
    top: 0;
    will-change: transform;
}
.fish svg {
    position: absolute;
    width: 100%;
    height: 100%;
    stroke-width: 2;
    transform: scaleX(var(--dir));
    filter: drop-shadow(0 1px 3px #03151b66);
}
.fish .tail {
    transform-origin: 36px 42px;
    animation: tail var(--pulse) infinite alternate ease-in-out;
}
@keyframes tail {
    to {
        transform: scaleX(0.63) skewY(8deg);
    }
}
.fish span {
    position: relative;
    left: calc(11px * var(--dir));
    color: #fff5db;
    -webkit-text-stroke: 3px #102028;
    paint-order: stroke fill;
    text-shadow: 0 1px 4px #102028;
    font-size: var(--fish-font);
    font-weight: bold;
    max-width: 78px;
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
}
.fish[aria-pressed='true'] svg,
.fish.marked svg,
.fish:hover svg {
    stroke-width: 3;
    filter: drop-shadow(0 0 5px #fff9);
}
.sea .fish:is(:hover, :focus-visible) {
    z-index: 2;
}
.sea .fish.near:is(:hover, :focus-visible) {
    z-index: 6;
}
.sea .bubble {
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
.sea .tilt {
    bottom: 24px;
    right: 85px;
    color: var(--sheet);
    font-size: 17px;
    z-index: 8;
}
.sea .tilt[aria-pressed='true'] {
    color: var(--gold);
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
.sea .crack {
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
.sea .crack:is(:hover, :focus-visible, [aria-pressed='true']) {
    color: var(--inverse);
    filter: drop-shadow(0 0 3px var(--paper));
}
.sea .bubble:is(:hover, :focus-visible) {
    animation-play-state: paused;
}
</style>
