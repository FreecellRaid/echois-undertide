<script setup>
import { 人物, 光照, 心境鱼, 成长圈, 环绕, 沉底, 碎片 } from '../scene.config.js';
import { computed, ref, onMounted, onBeforeUnmount, watch } from 'vue';
import { usePanelView } from '../../../panelView.js';
import {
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
const props = defineProps({ dreaming: Boolean, portraits: Object, speed: Number, light: Number });
const { current, gender, source } = props.portraits;
const { card, selected, toggleMood, canAct, busy, progress, event, wet } = usePanelView();
const sea = ref(),
    rays = ref(),
    foreground = ref(),
    hover = ref(null),
    pinned = ref(null);
const sourceX = computed(
    () => 710 + 人物.横移 + (Number(current.value.横向偏移) || 0) + 光照.光源偏移X,
);
const { available, tilt, toggle, failed, step } = useLight(sea, sourceX);
const crackHover = ref(null);
const activeCrack = computed(() =>
    cracks.value.find((f) => f.id === (crackHover.value ?? pinned.value)),
);
const hint = computed(() => hover.value || activeCrack.value?.description);
const fish = computed(() =>
    (card.value?.moods ?? [])
        .filter((m) => m.区域 === 'pool')
        .map((m) => ({ ...m, ...fishShape(m.原句 || m.别名) })),
);
const bubbles = computed(() =>
    scatterBubbles((card.value?.moods ?? []).filter((m) => m.区域 === 'growth')).map((m) => ({
        ...m,
        drift: bubbleStyle(m.原句 || m.别名),
    })),
);
const cracks = computed(() =>
    scatterCracks((card.value?.fragments ?? []).filter((f) => f.active !== false)).map((f) => ({
        ...f,
        d: crack(f.description, f.extraLength),
    })),
);
const drafts = new Map();
watch(
    () => [card.value?.name, props.dreaming],
    ([name, active]) => {
        if (name && !active) drafts.delete(name);
        if (active) hover.value = crackHover.value = pinned.value = null;
    },
);
const sceneStyle = {
    '--diver-color': 人物.剪影色,
    '--sink-time': 人物.单程漂浮时间 + 's',
    '--sink-start': 'translateY(' + 人物.上下偏移[0] + 'px) rotate(' + 人物.旋转角度[0] + 'deg)',
    '--sink-end': 'translateY(' + 人物.上下偏移[1] + 'px) rotate(' + 人物.旋转角度[1] + 'deg)',
    '--fish-bright': 心境鱼.亮面色,
    '--fish-dark': 心境鱼.暗面色,
    '--fish-font': 心境鱼.字号 + 'px',
    '--fish-dry-text': 心境鱼.干燥字色,
    '--resurfaced': 心境鱼.沉底后湿格色,
    '--fish-wet-text': 心境鱼.潮湿字色,
    '--bubble-color': 成长圈.颜色,
    '--bubble-font': 成长圈.字号 + 'px',
};
const portraitStyle = computed(() => {
    const row = current.value;
    const x = 人物.横移 + (Number(row.横向偏移) || 0);
    const y = 人物.纵移 + (Number(row.纵向偏移) || 0);
    const scale = 人物.缩放 * (Number(row.缩放) || 1);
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
    if (!hover.value && event.value?.name !== card.value?.name) {
        phase += (dt * props.speed) / 环绕.周期;
        floorTime += dt * props.speed;
    }

    const resting = fish.value.filter((m) => m.state === 2);
    let floor = 0;
    fish.value.forEach((m, i) => {
        const node = nodes.get(m.别名);
        if (!node) return;
        const sinking = m.state === 2;
        const point = sinking
            ? bottomPoint(
                  0.13 + floorTime / 沉底.周期 + floor++ / resting.length,
                  floorTime,
                  m.speed,
              )
            : position(phase + i / fish.value.length, fish.value.length);
        if (
            event.value?.aliases.includes(m.别名) &&
            event.value.name === card.value?.name &&
            !sinking
        ) {
            point.x = 370 + 190 * event.value.aliases.indexOf(m.别名);
            point.y = 640;
        }
        const previous = locations.get(m.别名) ?? point;
        const ease = 1 - Math.exp(-dt * 3);
        const x = previous.x + (point.x - previous.x) * ease,
            y = previous.y + (point.y - previous.y) * ease;
        locations.set(m.别名, { x, y });
        const bob = sinking ? 0 : Math.sin(time * m.speed * 0.56 + i) * 心境鱼.起伏幅度;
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
        Number(progress.value.梦的指针) || 0,
    );
    if (!props.dreaming)
        swim(ctx, foreground.value.getContext('2d'), phase, fish.value.length, time);
    frame = requestAnimationFrame(tick);
}
function repaint() {
    paintSea(sea.value, Number(progress.value.梦境深度) || 0);
}
watch(
    () => progress.value.梦境深度,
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
    if (!canAct.value || busy.value) return;
    if (m.state !== 2 || selected.value.includes(m.别名)) {
        const start = click.currentTarget.getBoundingClientRect();
        const adding = !selected.value.includes(m.别名);
        await toggleMood(m.别名);
        if (
            !adding ||
            !selected.value.includes(m.别名) ||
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
        m.别名 +
        ' · ' +
        m.面向 +
        '面 · ' +
        ['干燥', '潮湿', '沉底', '潮湿 · 不计入渗透'][m.state] +
        '　' +
        m.原句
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
                :key="f.id"
                class="crack"
                :style="{
                    left: f.x + 'px',
                    top: f.y + 'px',
                    transform: 'rotate(' + f.angle + 'deg) scale(' + 碎片.缩放 + ')',
                }"
                :aria-label="f.description"
                @mouseenter="crackHover = f.id"
                @mouseleave="crackHover = null"
                @focus="crackHover = f.id"
                @blur="crackHover = null"
                :aria-pressed="pinned === f.id"
                @click="pinned = pinned === f.id ? null : f.id"
            >
                <svg aria-hidden="true">
                    <path :d="f.d" fill="currentColor" stroke="transparent" stroke-width="15" />
                </svg>
            </button>
            <button
                v-for="m in fish"
                :key="m.别名"
                :ref="(el) => (el ? nodes.set(m.别名, el) : nodes.delete(m.别名))"
                class="fish"
                :class="{
                    dark: m.面向 === '暗',
                    hollow: m.state,
                    resting: m.state === 2,
                    resurfaced: m.state === 3,
                    marked: wet.includes(m.别名),
                }"
                :aria-label="describe(m)"
                :aria-pressed="selected.includes(m.别名)"
                :style="{ '--pulse': m.speed + 's' }"
                @mouseenter="hover = describe(m)"
                @mouseleave="hover = null"
                @focus="hover = describe(m)"
                @blur="hover = null"
                @click="choose(m, $event)"
            >
                <svg viewBox="0 0 146 80">
                    <path class="tail" :d="m.tail" />
                    <path :d="m.body" />
                    <circle cx="122" cy="38" r="2" fill="#243739" stroke="none" />
                </svg>
                <span v-if="!selected.includes(m.别名)">{{ m.别名 }}</span>
            </button>
            <button
                v-for="m in bubbles"
                :key="m.别名"
                class="bubble"
                :aria-label="describe(m)"
                :aria-pressed="selected.includes(m.别名)"
                :class="{ hollow: m.state }"
                :style="{ left: m.x + 'px', top: m.y + 'px', ...m.drift }"
                @mouseenter="hover = describe(m)"
                @mouseleave="hover = null"
                @focus="hover = describe(m)"
                @blur="hover = null"
                @click="choose(m, $event)"
            >
                <WaveRing :wet="m.state === 1" />
                {{ selected.includes(m.别名) ? '' : m.别名 }}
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
    --scale-gold: var(--fish-bright);
    color: var(--scale-gold);
}
.sea .fish.dark {
    --scale-gold: var(--fish-dark);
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
    fill: currentColor;
    stroke: currentColor;
    stroke-width: 1.6;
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
    color: var(--fish-dry-text);
    font-size: var(--fish-font);
    font-weight: bold;
    max-width: 78px;
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
}
.fish.hollow svg {
    fill: transparent;
    stroke: var(--scale-gold);
    stroke-width: 2;
}
.fish.hollow span {
    color: var(--fish-wet-text);
    text-shadow: 0 1px 4px #102028;
}
.fish.resurfaced svg {
    stroke: var(--resurfaced);
}
.fish.resurfaced span {
    color: var(--resurfaced);
}
.fish[aria-pressed='true'] svg,
.fish.marked svg,
.fish:hover svg {
    stroke: #fffbe1;
    stroke-width: 3;
    filter: drop-shadow(0 0 6px #f7dc72aa);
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
