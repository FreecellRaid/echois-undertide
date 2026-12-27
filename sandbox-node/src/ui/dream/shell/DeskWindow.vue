<script setup lang="ts">
import { computed } from "vue";
import {
    defaults,
    drag,
    fit,
    type WindowKind,
    type WindowLayout,
    type Area,
    type Box,
} from "./windows.ts";
const props = defineProps<{
    app: WindowKind;
    area: Area;
    locked: boolean;
    layout: WindowLayout;
    title: string;
    layer: number;
    index?: number;
}>();
const emit = defineEmits(["front", "hide", "close"]);
const custom = computed({
    get: () => props.layout.custom,
    set: (value) => {
        props.layout.custom = value;
    },
});
const full = computed({
    get: () => props.layout.full,
    set: (value) => {
        props.layout.full = value;
    },
});
const box = computed(() =>
    full.value
        ? { ...props.area, x: 0, y: 0 }
        : fit(custom.value ?? defaults(props.area, props.index)[props.app], props.area, props.app),
);
const style = computed(() => {
    const { x, y, w, h } = box.value;
    return {
        left: x + "px",
        top: y + "px",
        width: w + "px",
        height: h + "px",
        zIndex: props.layer,
    };
});
let gesture: { id: number; x: number; y: number; box: Box; edge: string } | undefined;
function start(e: PointerEvent, edge = "") {
    if (
        props.locked ||
        !e.isPrimary ||
        e.button !== 0 ||
        full.value ||
        (e.target as Element).closest("button")
    )
        return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, box: box.value, edge };
}
function move(e: PointerEvent) {
    const g = gesture;
    if (!props.locked && g && g.id === e.pointerId)
        custom.value = drag(g.box, props.area, props.app, g.edge, e.clientX - g.x, e.clientY - g.y);
}
function reset() {
    custom.value = undefined;
    full.value = false;
}
</script>
<template>
    <section
        class="win"
        :class="app"
        :style="style"
        :aria-label="title"
        @pointerdown.capture="emit('front')"
        @focusin="emit('front')"
        @pointermove="move"
        @lostpointercapture="gesture = undefined"
    >
        <div
            class="bar"
            :class="{ locked }"
            @pointerdown="start($event)"
            @dblclick.self="!locked && (full = !full)"
        >
            <slot name="icon" /><span>{{ title }}</span
            ><small><slot name="file" /></small>
            <button :title="'最小化' + title" @click="emit('hide')">
                <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1 9h8v2H1z" /></svg>
            </button>
            <button
                class="maximize"
                :disabled="locked"
                :title="full ? '还原' : '最大化'"
                @click="full = !full"
            >
                <svg viewBox="0 0 12 12" aria-hidden="true">
                    <path
                        v-if="full"
                        fill-rule="evenodd"
                        d="M3 0h9v9H9v3H0V3h3zM4 2v1h5v5h2V2zM1 5v6h7V5z"
                    />
                    <path v-else fill-rule="evenodd" d="M0 1h12v10H0zM1 3v7h10V3z" />
                </svg>
            </button>
            <button :title="'关闭' + title" @click="emit('close')">
                <svg viewBox="0 0 12 12" aria-hidden="true">
                    <path
                        d="M1 1h2v1h1v1h1v1h2V3h1V2h1V1h2v2h-1v1H9v1H8v2h1v1h1v1h1v2H9v-1H8V9H7V8H5v1H4v1H3v1H1V9h1V8h1V7h1V5H3V4H2V3H1z"
                    />
                </svg>
            </button>
        </div>
        <slot />
        <template v-if="!full && !locked"
            ><i
                v-for="edge in ['n', 'e', 's', 'w', 'ne', 'nw', 'se', 'sw']"
                :key="edge"
                class="edge"
                :class="edge"
                :style="{ cursor: edge + '-resize' }"
                @pointerdown="start($event, edge)"
                @dblclick="reset"
                title="拖动调整大小，双击复位"
        /></template>
    </section>
</template>
<style scoped>
.bar span,
.bar small,
.bar :deep(svg) {
    pointer-events: none;
}
.bar span {
    overflow: hidden;
    text-overflow: ellipsis;
}
.bar button svg {
    width: 12px;
    height: 12px;
    fill: currentColor;
    shape-rendering: crispEdges;
}
.bar button {
    display: grid;
    place-items: center;
    flex: none;
}
.bar small {
    white-space: nowrap;
    overflow: hidden;
}
.bar {
    cursor: move;
    user-select: none;
    touch-action: none;
    white-space: nowrap;
}
.bar.locked {
    cursor: default;
    touch-action: auto;
}
.bar button:disabled {
    opacity: 0.5;
    cursor: default;
}
.edge {
    position: absolute;
    touch-action: none;
    width: 12px;
    height: 12px;
    z-index: 3;
}
.n,
.s {
    height: 7px;
    width: auto;
    left: 8px;
    right: 8px;
}
.e,
.w {
    width: 7px;
    height: auto;
    top: 8px;
    bottom: 8px;
}
.n,
.ne,
.nw {
    top: -3px;
}
.s,
.se,
.sw {
    bottom: -3px;
}
.w,
.nw,
.sw {
    left: -3px;
}
.e,
.ne,
.se {
    right: -3px;
}
.se {
    background: repeating-linear-gradient(135deg, #77689f 0 1px, white 1px 2px);
    clip-path: polygon(100% 0, 100% 100%, 0 100%);
    bottom: 1px;
    right: 1px;
}
</style>
