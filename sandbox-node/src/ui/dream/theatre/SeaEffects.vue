<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { origins, slope, wave } from "./school.ts";
import sprites from "echois-image:images/dream-fish.png";
import SeaBackdrop from "./SeaBackdrop.vue";
import { sceneLabels } from "./sceneLabels.ts";

const props = defineProps<{ name: string }>();
const sea = ref<HTMLCanvasElement>(),
    fish = ref<HTMLImageElement>(),
    dots = ref<HTMLCanvasElement>(),
    school = ref<HTMLCanvasElement>();
const labels = ref<string[]>([]);
const grid = Float32Array.from({ length: 65536 }, () => Math.random());
function smooth(x: number) {
    return x * x * (3 - 2 * x);
}
function noise(x: number, y: number) {
    const i = Math.floor(x),
        j = Math.floor(y),
        a = smooth(x - i),
        b = smooth(y - j);
    const k = (j & 255) * 256,
        l = ((j + 1) & 255) * 256,
        m = i & 255,
        n = (i + 1) & 255;
    return (
        (grid[k + m] * (1 - a) + grid[k + n] * a) * (1 - b) +
        (grid[l + m] * (1 - a) + grid[l + n] * a) * b
    );
}
function onBackdrop(mask: HTMLCanvasElement) {
    sea.value = mask;
    if (dots.value) paintDots(dots.value.getContext("2d")!, mask, performance.now() / 1000);
}
function paintDots(ink: CanvasRenderingContext2D, mask: HTMLCanvasElement, t: number) {
    if (!mask.width || !mask.height) return;
    const scale = 1600 / Math.max(mask.width, mask.height);
    const width = Math.round(mask.width * scale);
    const height = Math.round(mask.height * scale);
    if (ink.canvas.width !== width || ink.canvas.height !== height) {
        ink.canvas.width = width;
        ink.canvas.height = height;
    }
    ink.clearRect(0, 0, width, height);
    ink.fillStyle = "rgba(225,244,255,.58)";
    ink.beginPath();
    const motion = 4 * Math.sin(t * 0.14);
    for (let j = 0; j * 8 < height; j++)
        for (let i = 0; i * 11.3 < width; i++) {
            const x = 11.3 * i + (j % 2) * 5.65,
                y = 8 * j;
            const v =
                0.62 * noise(x / 220 + motion * 0.093, y / 165 + motion * 0.046) +
                0.28 * noise(x / 93 - motion * 0.065, y / 84 + motion * 0.12) +
                0.1 * noise(x / 38, y / 42 - motion * 0.1);
            const r = 1.86 * smooth(Math.min(1, Math.max(0, (v - 0.362) / 0.28)));
            if (r > 0.17) {
                ink.moveTo(x + r, y);
                ink.arc(x, y, r, 0, Math.PI * 2);
            }
        }
    ink.fill();
    // 只在有海水的区域留网点，四块透明开口保留原场景。
    ink.globalCompositeOperation = "destination-in";
    ink.drawImage(mask, 0, 0, width, height);
    ink.globalCompositeOperation = "source-over";
}
function swim(ctx: CanvasRenderingContext2D, img: HTMLImageElement, t: number) {
    if (!img.naturalWidth) return;
    const { width, height } = ctx.canvas;
    ctx.clearRect(0, 0, width, height);
    const scale = 0.85 * Math.min(width / 1600, height / 900);
    origins.forEach(([start, y0], i) => {
        const x = ((start + 59 * t + 140) % 1880) - 140;
        const y = wave(x) + y0 - wave(start) + 2.5 * Math.sin(2.2 * t + start);
        ctx.save();
        ctx.translate((x * width) / 1600, (y * height) / 900);
        ctx.rotate(slope(x) - slope(start) + 0.022 * Math.sin(3 * t + start));
        ctx.scale(scale, scale);
        ctx.drawImage(img, (i % 6) * 240, Math.floor(i / 6) * 120, 240, 120, -120, -60, 240, 120);
        ctx.restore();
    });
}
let frame = 0;
let resize: ResizeObserver;
onMounted(() => {
    const canvas = school.value!,
        ctx = canvas.getContext("2d")!,
        ink = dots.value!.getContext("2d")!;
    resize = new ResizeObserver(([{ contentRect }]) => {
        const density = Math.min(
            devicePixelRatio,
            2400 / Math.max(1, contentRect.width, contentRect.height),
        );
        canvas.width = Math.round(contentRect.width * density);
        canvas.height = Math.round(contentRect.height * density);
    });
    resize.observe(canvas);
    let last = -1,
        painted = -1;
    function tick(now: number) {
        frame = requestAnimationFrame(tick);
        if (now - last < 30 || !canvas.width || !canvas.height) return;
        last = now;
        const t = now / 1000;
        swim(ctx, fish.value!, t);
        if (now - painted >= 120 || painted < 0) {
            painted = now;
            if (sea.value) paintDots(ink, sea.value, t);
            labels.value = sceneLabels(props.name, t);
        }
    }
    frame = requestAnimationFrame(tick);
});
onUnmounted(() => {
    cancelAnimationFrame(frame);
    resize.disconnect();
});
</script>
<template>
    <SeaBackdrop @paint="onBackdrop" />
    <canvas ref="dots" width="1600" height="900" aria-hidden="true" />
    <img ref="fish" hidden :src="sprites" alt="" />
    <strong v-for="(label, i) in labels" :key="i" :title="name" aria-hidden="true">{{
        label
    }}</strong>
    <canvas ref="school" class="school" aria-hidden="true" />
</template>
<style scoped>
canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    object-fit: fill;
}
.school {
    filter: drop-shadow(0 2.2cqh 0 #0005);
}
strong {
    position: absolute;
    max-width: 31%;
    font: normal clamp(12px, min(2.75cqw, 5cqh), 44px) / 1.15 var(--serif);
    text-shadow: 1px 1px 2px #07093c99;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
strong::before {
    content: "■";
}
strong:nth-of-type(1) {
    left: 2.3%;
    top: 5%;
}
strong:nth-of-type(2) {
    left: 23%;
    top: 76%;
}
strong:nth-of-type(3) {
    left: 67%;
    top: 7%;
}
strong:nth-of-type(4) {
    left: 65.3%;
    top: 85%;
}
</style>
