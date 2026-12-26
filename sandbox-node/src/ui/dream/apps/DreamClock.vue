<script setup lang="ts">
import { computed, ref, watchEffect } from "vue";
import { usePanelView } from "../../../composables/panel.ts";
import { dialSize, dreamTime, drawClock } from "./clock.ts";

const { progress } = usePanelView();
const time = computed(() => dreamTime(progress.value.dreamPointer));
const face = ref<HTMLCanvasElement>();
watchEffect(() => {
    const ctx = face.value?.getContext("2d");
    if (ctx) drawClock(ctx, time.value.hour);
});
</script>
<template>
    <div class="clockface">
        <canvas ref="face" :width="dialSize" :height="dialSize" aria-hidden="true" />
        <b>{{ String(time.hour).padStart(2, "0") }}:00 · {{ time.phase }}</b>
    </div>
</template>
<style scoped>
.clockface {
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    justify-items: center;
    gap: 6px;
    flex: 1;
    min-height: 0;
    padding: 9px;
    background: linear-gradient(#d3c9ff, #ffeaf6);
    box-shadow: var(--well);
}
canvas {
    width: 100%;
    height: 100%;
    object-fit: contain;
    image-rendering: pixelated;
    filter: drop-shadow(2px 3px #b5a1da);
}
b {
    font: var(--dream-size) var(--serif);
}
</style>
