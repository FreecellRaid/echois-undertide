<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };

import { nextTick, computed, ref, toRef, watch } from 'vue';
import { sceneLeft, portraitConfig, lightConfig, fishConfig, growthConfig } from '../config.ts';
import { usePanelView } from '../../../composables/panel.ts';
import type { Card, Mood } from '../../../types/models.ts';
import type { Settings } from '../settings/useSettings.ts';
import DreamStage from '../infiltration/DreamStage.vue';
import SceneHint from './SceneHint.vue';
import PortraitLayer from './PortraitLayer.vue';
import BubbleLayer from './BubbleLayer.vue';
import CrackLayer from './CrackLayer.vue';
import type { Quality } from './waterMotion.ts';
import { useOcean } from './useOcean.ts';
import { fishPaint } from './geometry.ts';
import { animateChoice, describe, moodLabel } from './interaction.ts';
const props = defineProps<{
    card: Card | null;
    settings: boolean;
    dreaming: boolean;
    portraits: Settings['portraits'];
    height: number;
    extension: number;
    quality: Quality;
    speed: number;
    light: number;
}>();
const emit = defineEmits<{ slow: [] }>();
const { current, gender, source } = props.portraits;
const card = toRef(props, 'card');
const view = usePanelView();
const { selected: selection, toggleMood, canPick, canAct, busy, dreamDraft, retryNeeded } = view;
const observing = ref(false);
const portraitHover = ref(false);
const portraitAction = computed(() =>
    props.dreaming ? labels.repick : observing.value ? labels.resume : labels.observe,
);
const portraitDisabled = computed(
    () =>
        props.settings ||
        !card.value ||
        (props.dreaming && (busy.value || retryNeeded.value || !dreamDraft.value.chosen.length)),
);
function clickPortrait() {
    if (portraitDisabled.value) return;
    cracks.value?.clear();
    if (props.dreaming) dreamDraft.value.chosen = [];
    else observing.value = !observing.value;
}
function unavailable(alias: string) {
    return props.settings || !canAct.value || !canPick(alias);
}
const selected = computed(() => (props.settings ? [] : selection.value));
const hover = ref<string | null>(null);
const hoveredMood = computed(() => card.value?.moods.find((m) => m.alias === hover.value));
watch(hoveredMood, (m) => {
    if (!m) hover.value = null;
});
const cracks = ref<InstanceType<typeof CrackLayer>>();
const sourceX = computed(
    () =>
        sceneLeft +
        560 +
        portraitConfig.offsetX +
        (Number(current.value.offsetX) || 0) +
        lightConfig.sourceOffsetX,
);
const { portraitBands, strips, nodes, fish, available, tilt, toggle, failed } = useOcean(
    props,
    card,
    sourceX,
    hover,
    observing,
    view,
    () => emit('slow'),
);
watch([() => props.dreaming, () => props.settings, () => card.value?.name], () => {
    hover.value = null;
    portraitHover.value = false;
    observing.value = false;
});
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
function bindStrip(y: number, el: unknown) {
    if (el instanceof SVGRectElement) strips.set(y, el);
    else strips.delete(y);
}
function bindFish(alias: string, el: unknown) {
    if (el instanceof HTMLElement) nodes.set(alias, el);
    else nodes.delete(alias);
}
async function choose(m: Mood, click: MouseEvent) {
    if (busy.value || unavailable(m.alias)) return;
    const start = (click.currentTarget as HTMLElement).getBoundingClientRect();
    const adding = !selected.value.includes(m.alias);
    toggleMood(m.alias);
    await nextTick();
    if (
        !adding ||
        !selected.value.includes(m.alias) ||
        matchMedia('(prefers-reduced-motion: reduce)').matches
    )
        return;
    animateChoice(start);
}
</script>
<template>
    <div
        class="sea"
        :class="{ altered: dreaming, choosing: selected.length && !dreaming }"
        :style="sceneStyle"
        @click.self="cracks?.clear()"
    >
        <canvas ref="sea" class="wash" width="1600"></canvas>
        <canvas
            ref="motion"
            class="motion"
            :width="400 + extension / 4"
            :height="Math.ceil(height / 4)"
        ></canvas>
        <canvas ref="rays" width="1600" :height="height"></canvas>
        <button
            v-if="available && !dreaming"
            class="tilt"
            :aria-pressed="tilt"
            :disabled="failed"
            @click="toggle"
        >
            {{ failed ? labels.touchLight : tilt ? labels.disableTilt : labels.enableTilt }}
        </button>
        <canvas ref="foreground" class="near-shoal" width="1600" :height="height"></canvas>
        <svg
            v-if="quality === 'fine'"
            width="0"
            height="0"
            aria-hidden="true"
            style="position: absolute"
        >
            <defs>
                <!-- 红通道控制横移，绿色保持中性，保留原图透明度和剪影动画。 -->
                <g id="portrait-strips">
                    <rect
                        v-for="band in portraitBands"
                        :key="band.y"
                        :ref="(el) => bindStrip(band.y, el)"
                        :y="band.y"
                        width="265"
                        :height="band.size"
                        fill="rgb(128,128,0)"
                    />
                </g>
                <filter id="portrait-water" color-interpolation-filters="sRGB">
                    <feImage
                        href="#portrait-strips"
                        x="0"
                        y="0"
                        width="265"
                        height="375"
                        result="map"
                    />
                    <feDisplacementMap
                        in="SourceGraphic"
                        in2="map"
                        scale="7"
                        xChannelSelector="R"
                        yChannelSelector="G"
                    />
                </filter>
            </defs>
        </svg>
        <PortraitLayer
            :class="{ refracted: quality === 'fine' }"
            :source="source"
            :gender="gender"
            :inverted="dreaming"
            :style="portraitStyle"
            :disabled="portraitDisabled"
            :aria-label="portraitAction"
            :aria-pressed="dreaming ? undefined : observing"
            @mouseenter="portraitHover = true"
            @mouseleave="portraitHover = false"
            @focus="portraitHover = true"
            @blur="portraitHover = false"
            @click="clickPortrait"
        />
        <SceneHint v-if="portraitHover && !portraitDisabled && !hover">{{
            portraitAction
        }}</SceneHint>
        <DreamStage v-if="dreaming && card" :key="card.name" :offset="portraitStyle.transform" />
        <template v-else>
            <CrackLayer
                ref="cracks"
                :key="card?.name"
                :records="card?.fragments ?? []"
                :hidden="!!hover || (portraitHover && !portraitDisabled)"
            />
            <button
                v-for="m in fish"
                :key="m.alias"
                :ref="(el) => bindFish(m.alias, el)"
                class="fish"
                :aria-label="describe(m)"
                :aria-pressed="selected.includes(m.alias)"
                :aria-disabled="unavailable(m.alias)"
                :style="{ '--pulse': m.speed + 's' }"
                @mouseenter="hover = m.alias"
                @mouseleave="hover = null"
                @focus="hover = m.alias"
                @blur="hover = null"
                @click="choose(m, $event)"
            >
                <svg viewBox="0 0 146 80" :style="fishPaint(m)">
                    <path class="tail" :d="m.tail" />
                    <path :d="m.body" />
                </svg>
                <span>{{ moodLabel(m.alias, selected) }}</span>
            </button>
            <BubbleLayer
                :moods="card?.moods ?? []"
                :selected="selected"
                :observing="observing"
                :unavailable="unavailable"
                @hover="hover = $event"
                @choose="choose"
            />
            <SceneHint v-if="hoveredMood">{{ describe(hoveredMood) }}</SceneHint>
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

.sea {
    left: calc(var(--scene-left) - 150px);
    width: 1120px;
    height: 100%;
    position: relative;
    isolation: isolate;
}
/* 海水和光照覆盖整页，抵消场景左移；鱼群与立绘仍使用场景坐标。 */
.sea canvas {
    transition: filter 1.1s;
    position: absolute;
    top: 0;
    width: 1600px;
    height: 100%;
    pointer-events: none;
    left: calc(0px - var(--scene-left));
}
/* 仅底图和低分辨率水纹向左加宽，光束和鱼群保留原坐标系。 */
.sea .wash,
.sea .motion {
    --extension: v-bind("extension + 'px'");
    left: calc(0px - var(--scene-left) - var(--extension));
    width: calc(1600px + var(--extension));
}
.sea .motion {
    mask-image: linear-gradient(
        90deg,
        black calc(1056px + var(--extension)),
        transparent calc(1296px + var(--extension))
    );
}
.sea .motion + canvas {
    mask-image: linear-gradient(90deg, transparent 4%, black 16%, black 74%, transparent 91%);
}
.sea button {
    position: absolute;
    display: grid;
    place-items: center;
}
.sea button[aria-disabled='true'] {
    cursor: default;
}
.choosing button[aria-disabled='true']:not(:hover, :focus-visible) {
    opacity: 0.56;
}
.sea .near-shoal {
    z-index: 4;
}
.sea .fish.near {
    z-index: 5;
}
.fish {
    color: #11282c;
    z-index: 1;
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
</style>
