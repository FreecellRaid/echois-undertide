<script setup>
import { computed, ref, onMounted, onBeforeUnmount, watch } from 'vue';
import { usePanelView } from '../../panelView.js';
import { fishShape, position, crack, bubblePoint, bubbleStyle, bottomPoint } from './geometry.js';
import WaveRing from './WaveRing.vue';
import { useLight } from './useLight.js';
import { paintSea, lightWater, swim } from './ocean.js';
import Silhouette from './Silhouette.vue';
const props = defineProps({ portraits: Object, speed: Number, light: Number });
const { current, gender, source } = props.portraits;
const { card, selected, toggleMood, canAct, busy, progress, event, wet } = usePanelView();
const sea = ref(),
    rays = ref(),
    foreground = ref(),
    hover = ref(null),
    pinned = ref(null);
const { available, tilt, toggle, failed, step } = useLight(sea);
const hint = computed(() => hover.value || pinned.value);
const fish = computed(() =>
    (card.value?.moods ?? [])
        .filter((m) => m.区域 === 'pool')
        .map((m) => ({ ...m, ...fishShape(m.原句 || m.别名) })),
);
const bubbles = computed(() =>
    (card.value?.moods ?? [])
        .filter((m) => m.区域 === 'growth')
        .map((m) => ({ ...m, drift: bubbleStyle(m.原句 || m.别名) })),
);
const cracks = computed(() =>
    (card.value?.fragments ?? [])
        .filter((f) => f.active !== false)
        .map((f, i) => ({ ...f, ...crack(f.description, i) })),
);
const portraitStyle = computed(() => ({
    transform:
        'translate(' +
        (Number(current.value.横向偏移) || 0) +
        'px,' +
        (Number(current.value.纵向偏移) || 0) +
        'px) scale(' +
        (Number(current.value.缩放) || 1) +
        ')',
}));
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
        phase += (dt * props.speed) / 120;
        floorTime += dt * props.speed;
    }

    const resting = fish.value.filter((m) => m.state === 2);
    let floor = 0;
    fish.value.forEach((m, i) => {
        const node = nodes.get(m.别名);
        if (!node) return;
        const sinking = m.state === 2;
        const point = sinking
            ? bottomPoint(0.13 + floorTime / 76 + floor++ / resting.length, floorTime, m.speed)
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
        const bob = sinking ? 0 : Math.sin(time * m.speed * 0.56 + i) * 7;
        node.style.transform =
            'translate(' + (x - 73) + 'px,' + (y - 40 + bob) + 'px) scale(' + m.size + ')';
        node.style.setProperty('--dir', point.direction);
        node.classList.toggle('near', point.front && !sinking);
    });
    const ctx = rays.value.getContext('2d');
    lightWater(ctx, step(dt), time, props.light, Number(progress.value.梦的指针) || 0);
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
        hover.value = pinned.value = null;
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
    if (m.state === 0 || selected.value.includes(m.别名)) {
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
    } else if (m.state === 1 && m.区域 === 'pool' && card.value.infiltrationDue) {
        if (wet.value.includes(m.别名)) wet.value = wet.value.filter((a) => a !== m.别名);
        else if (wet.value.length < 3) wet.value.push(m.别名);
    }
}
function describe(m) {
    return m.别名 + ' · ' + m.面向 + '面 · ' + ['干燥', '潮湿', '沉底'][m.state] + '　' + m.原句;
}
</script>
<template>
    <div class="sea" @click.self="pinned = null">
        <canvas ref="sea" width="1600" height="900"></canvas>
        <canvas ref="rays" width="1600" height="900"></canvas>
        <button
            v-if="available"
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
        <button
            v-for="f in cracks"
            :key="f.id"
            class="crack"
            :style="{
                left: f.left + '%',
                top: f.top + '%',
                transform: 'rotate(' + f.angle + 'deg)',
            }"
            :aria-label="f.description"
            @mouseenter="hover = f.description"
            @mouseleave="hover = null"
            @click="pinned = pinned === f.description ? null : f.description"
        >
            <svg viewBox="0 0 80 70"><path :d="f.d" fill="currentColor" /></svg>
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
            v-for="(m, i) in bubbles"
            :key="m.别名"
            class="bubble"
            :aria-label="describe(m)"
            :aria-pressed="selected.includes(m.别名)"
            :class="{ hollow: m.state }"
            :style="{ ...bubblePoint(i, bubbles.length), ...m.drift }"
            @mouseenter="hover = describe(m)"
            @mouseleave="hover = null"
            @focus="hover = describe(m)"
            @blur="hover = null"
            @click="choose(m, $event)"
        >
            <WaveRing :wet="m.state === 1" />
            {{ selected.includes(m.别名) ? '' : m.别名 }}
        </button>
        <div v-if="hint" class="hint">{{ hint }}</div>
    </div>
</template>
