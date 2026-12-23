<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef } from 'vue';
import labels from '../../resources/labels.json' with { type: 'json' };

const container = useTemplateRef('container');
const width = ref(0);
const height = ref(0);
const viewport = ref(innerWidth);
const stacked = computed(() => viewport.value <= 570);
const axis = computed(() => (stacked.value ? 'height' : 'width'));
const ratios = reactive<{ width?: number; height?: number }>({});
const gap = 18;
const space = computed(() => Math.max(1, (stacked.value ? height.value : width.value) - gap));
const minimum = computed(() => (stacked.value ? 270 : 240));
const maximum = computed(() => Math.max(minimum.value, space.value - (stacked.value ? 138 : 154)));
const clamp = (value: number) => Math.max(minimum.value, Math.min(maximum.value, value));
const size = computed(() => {
    const ratio = ratios[axis.value];
    if (ratio !== undefined) return clamp(space.value * ratio);
    if (stacked.value) return clamp(Math.max(310, (space.value * 5) / 9));
    return clamp(viewport.value <= 800 ? 250 : Math.min(380, Math.max(284, viewport.value * 0.29)));
});

let drag: { id: number; start: number; size: number } | undefined;
const observer = new ResizeObserver(([entry]) => {
    width.value = entry.contentRect.width;
    height.value = entry.contentRect.height;
    viewport.value = innerWidth;
    drag = undefined;
});
onMounted(() => observer.observe(container.value!));
onBeforeUnmount(() => observer.disconnect());

function coordinate(event: PointerEvent) {
    return stacked.value ? event.clientY : event.clientX;
}
function start(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, start: coordinate(event), size: size.value };
}
function move(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    const delta = coordinate(event) - drag.start;
    ratios[axis.value] = clamp(drag.size - delta) / space.value;
}
let lastTap = 0;
function end(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    if (event.pointerType === 'touch' && Math.abs(coordinate(event) - drag.start) < 4) {
        if (lastTap && event.timeStamp - lastTap < 350) reset();
        lastTap = event.timeStamp;
    } else lastTap = 0;
    drag = undefined;
}
function reset() {
    delete ratios[axis.value];
}
function adjust(event: KeyboardEvent) {
    const [grow, shrink] = stacked.value ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
    if (event.key === 'Enter') reset();
    else if (event.key === grow || event.key === shrink)
        ratios[axis.value] = clamp(size.value + (event.key === grow ? 16 : -16)) / space.value;
    else return;
    event.preventDefault();
    event.stopPropagation();
}
</script>
<template>
    <div ref="container" class="split" :class="{ stacked }">
        <slot name="moods" />
        <div
            class="grip"
            role="separator"
            tabindex="0"
            :aria-label="labels.resizeJournal"
            :title="labels.resizeJournal"
            :aria-orientation="stacked ? 'horizontal' : 'vertical'"
            :aria-valuemin="minimum"
            :aria-valuemax="Math.round(maximum)"
            :aria-valuenow="Math.round(size)"
            @pointerdown="start"
            @pointermove="move"
            @pointerup="end"
            @lostpointercapture="drag = undefined"
            @dblclick="reset"
            @keydown="adjust"
        ></div>
        <slot />
    </div>
</template>
<style scoped>
.split {
    display: grid;
    --gap: v-bind("gap + 'px'");
    --size: v-bind("size + 'px'");
    grid-template-columns: minmax(0, 1fr) var(--gap) var(--size);
    grid-template-rows: minmax(0, 1fr);
}
.split.stacked {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) var(--gap) var(--size);
}
.grip {
    display: grid;
    place-items: center;
    cursor: col-resize;
    touch-action: none;
    user-select: none;
    color: var(--rule);
}
.stacked .grip {
    cursor: row-resize;
}
.grip::before,
.grip::after {
    content: '';
    grid-area: 1 / 1;
    background: currentColor;
    border-radius: 4px;
    width: 1px;
    height: 100%;
}
.grip::after {
    width: 5px;
    height: 42px;
}
.stacked .grip::before {
    width: 100%;
    height: 1px;
}
.stacked .grip::after {
    width: 42px;
    height: 5px;
}
.grip:is(:hover, :focus-visible, :active)::after {
    background: var(--gold);
    box-shadow: 0 0 0 1px var(--accent);
}
</style>
