<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { layers, paintSea } from "./layers.ts";
const emit = defineEmits<{ paint: [canvas: HTMLCanvasElement] }>();
const canvas = ref<HTMLCanvasElement>();
function paint() {
    const el = canvas.value;
    if (!el || !el.width || !el.height) return;
    const images = el.querySelectorAll("img");
    if (images.length !== layers.length || Array.from(images).some((img) => !img.naturalWidth))
        return;
    paintSea(el, images);
    emit("paint", el);
}
const observer = new ResizeObserver(([{ contentRect: r }]) => {
    const el = canvas.value;
    if (!el) return;
    const density = Math.min(devicePixelRatio, 2400 / Math.max(1, r.width, r.height));
    el.width = Math.round(r.width * density);
    el.height = Math.round(r.height * density);
    paint();
});
onMounted(() => observer.observe(canvas.value!));
onUnmounted(() => observer.disconnect());
</script>
<template>
    <canvas ref="canvas" aria-hidden="true">
        <img v-for="src in layers" :key="src" :src="src" alt="" @load="paint" />
    </canvas>
</template>
<style scoped>
canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
}
</style>
