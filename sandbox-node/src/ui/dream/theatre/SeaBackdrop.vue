<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import first from "echois-image:images/dream-mask-1.png";
import second from "echois-image:images/dream-mask-2.png";
import third from "echois-image:images/dream-mask-3.png";
import fourth from "echois-image:images/dream-mask-4.png";
import top from "echois-image:images/dream-wave-top.png";
import bottom from "echois-image:images/dream-wave-bottom.png";
import { sceneLayout } from "./sceneLayout.ts";
const emit = defineEmits<{ paint: [canvas: HTMLCanvasElement] }>();
const canvas = ref<HTMLCanvasElement>();
const layers = [first, second, third, fourth, top, bottom];
function paint() {
    const el = canvas.value;
    if (!el || !el.width || !el.height) return;
    const images = el.querySelectorAll("img");
    if (images.length !== layers.length || Array.from(images).some((img) => !img.naturalWidth))
        return;
    const ctx = el.getContext("2d")!;
    const { width: w, height: h } = el;
    const scale = Math.min(w / 1600, h / 900);
    ctx.fillStyle = "#0019ff";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(images[4], w - 1105 * scale, -121 * scale, 1293 * scale, 705 * scale);
    ctx.drawImage(images[5], -234 * scale, h - 450 * scale, 1293 * scale, 705 * scale);
    ctx.globalCompositeOperation = "destination-out";
    sceneLayout(w, h).forEach(({ x, y, width, height, cut }, i) => {
        const img = images[i];
        // 第三块在原稿顶部裁掉 46px。纵向只延展实心段，保留两端笔刷。
        const start = i === 2 ? 46 : 0;
        const end = img.naturalHeight;
        const head = Math.round((cut - start) * scale),
            tail = Math.round((end - cut) * scale);
        const middle = height - head - tail;
        if (middle <= 0) {
            ctx.drawImage(img, 0, start, img.naturalWidth, end - start, x, y, width, height);
            return;
        }
        ctx.drawImage(img, 0, start, img.naturalWidth, cut - start, x, y, width, head);
        ctx.drawImage(img, 0, cut, img.naturalWidth, 1, x, y + head, width, middle);
        ctx.drawImage(img, 0, cut, img.naturalWidth, end - cut, x, y + height - tail, width, tail);
    });
    ctx.globalCompositeOperation = "source-over";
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
