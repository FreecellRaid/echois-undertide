<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from "vue";
import { wallpaperShade } from "../apps/clock.ts";
defineProps<{ pointer: number }>();
const canvas = ref<HTMLCanvasElement>();
// 低分辨率绘制云层和海面，缩放时保留像素边缘。
function paint() {
    const el = canvas.value!;
    const w = (el.width = Math.max(160, Math.round(el.clientWidth / 3)));
    const h = (el.height = Math.max(130, Math.round(el.clientHeight / 3)));
    const ctx = el.getContext("2d")!;
    const horizon = Math.floor(h * 0.73);
    let seed = 98;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    for (const [offset, color] of [
        [0, "#5653bc"],
        [0.29, "#9596fa"],
        [0.59, "#ffbfe0"],
        [0.73, "#ffefd6"],
        [0.731, "#8e8ae9"],
        [0.84, "#8574d2"],
        [1, "#39368e"],
    ] as const)
        gradient.addColorStop(offset, color);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    function rect(x: number, y: number, width: number, height: number, c: string) {
        ctx.fillStyle = c;
        ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(width), height);
    }
    for (let i = 0; i < w * 0.65; i++) {
        const x = random() * w,
            y = random() * h * 0.6;
        rect(x, y, 1, 1, "#fffbec");
        if (i % 12 === 0) {
            rect(x - 1, y, 3, 1, "#fff");
            rect(x, y - 2, 1, 5, "#fff");
        }
    }
    const moon = w * 0.79;
    for (let y = -15; y <= 15; y++) {
        const r = Math.sqrt(225 - y * y);
        rect(moon - r, 19 + y, 2 * r, 1, "#fff8cc");
    }
    // 用独立的随机序列固定云团构图，避免改变窗口宽度时云朵重新洗牌。
    seed = 2707;
    const unit = Math.min(w / 400, h / 250);
    function oval(cx: number, cy: number, rx: number, ry: number, color: string) {
        for (let row = Math.ceil(cy - ry); row <= cy + ry; row++) {
            const dx = rx * Math.sqrt(Math.max(0, 1 - ((row - cy) / ry) ** 2));
            rect(cx - dx, row, dx * 2, 1, color);
        }
    }
    // 由远到近叠放云瓣，朝向画面中央的一侧留出暖色亮边。
    function cloud(x: number, y: number, size: number, shape: number[][]) {
        const scale = unit * size;
        const side = x < 0.5 ? 1 : -1;
        for (const [dx, dy, width, height] of shape) {
            const cx = w * x + side * dx * scale,
                cy = h * y + dy * scale;
            const rx = width * scale,
                ry = height * scale;
            const light = 0.12 + random() * 0.18;
            oval(cx, cy, rx, ry, "#fff1e3");
            oval(cx - side * rx * 0.06, cy + ry * 0.09, rx * 0.98, ry * 0.99, "#ffcee0");
            oval(cx - side * rx * 0.13, cy + ry * light, rx * 0.96, ry * 0.93, "#e8b7ec");
            oval(cx - side * rx * 0.18, cy + ry * 0.48, rx * 0.88, ry * 0.79, "#c7adef");
        }
        for (let i = 0; i < 12; i++) {
            oval(
                w * x + side * (random() * 83 - 23) * scale,
                h * y + (random() * 6 + 4) * scale,
                (random() * 13 + 4) * scale,
                scale * (0.4 + random()),
                i % 3 ? "#d3b5f0" : "#ffd6e5",
            );
        }
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, horizon);
    ctx.clip();
    // 远云在地平线附近连成薄雾，中部留出月光。
    for (let i = 0; i < 80; i++) {
        const x = random() * w;
        const bank = Math.abs(x / w - 0.55) * 2;
        const rise = (3 + bank * (9 + random() * 14)) * unit;
        oval(x, horizon - rise * 0.44, unit * (5 + random() * 15), rise * 0.58, "#ffe6da");
    }
    for (let i = 0; i < 56; i++) {
        const x = random() * w;
        oval(
            x,
            horizon,
            unit * (6 + random() * 23),
            unit * (3 + Math.abs(x / w - 0.6) * random() * 25),
            "#ffcdd6",
        );
    }
    cloud(0.025, 0.46, 1.65, [
        [-5, -20, 21, 20],
        [13, -14, 12, 14],
        [24, -8, 11, 9],
        [34, -5, 8, 6],
        [-4, -5, 23, 13],
        [4, -9, 9, 8],
        [16, -2, 14, 8],
        [32, 0, 14, 5],
        [44, 1, 8, 4],
        [49, 4, 13, 2],
        [12, 4, 19, 5],
    ]);
    cloud(0.98, 0.38, 1.32, [
        [-6, -11, 15, 15],
        [9, -16, 13, 15],
        [24, -12, 10, 10],
        [33, -6, 9, 8],
        [4, -4, 15, 9],
        [19, 0, 18, 7],
        [40, 1, 15, 4],
        [56, 3, 11, 2],
    ]);
    cloud(0.88, 0.56, 1.06, [
        [-23, -11, 19, 12],
        [-3, -5, 12, 10],
        [12, -6, 10, 7],
        [24, 0, 13, 5],
        [-21, 0, 22, 9],
        [1, 2, 18, 6],
        [39, 3, 15, 2],
    ]);
    cloud(0.26, 0.58, 0.69, [
        [-12, -3, 12, 6],
        [3, -6, 8, 8],
        [13, -3, 8, 5],
        [20, 1, 13, 4],
        [3, 2, 16, 4],
    ]);
    for (const [x, y, r] of [
        [0.29, 0.35, 19],
        [0.61, 0.49, 13],
        [0.76, 0.26, 9],
        [0.5, 0.65, 18],
        [0.12, 0.6, 14],
    ]) {
        for (let i = 0; i < 7; i++)
            oval(
                w * x + unit * r * (random() * 2 - 1),
                h * y + unit * i * 0.7,
                unit * r * random(),
                unit * 0.8,
                "#fff1e6aa",
            );
    }
    ctx.restore();
    rect(0, horizon, w, 1, "#ffe4da");
    for (let i = 0; i < w * 3; i++) {
        const y = random() * (h - horizon),
            x = random() * w;
        rect(
            x,
            horizon + y,
            random() * (3 + y * 0.17),
            1,
            Math.abs(x - moon) < 8 + y * 0.45 ? "#ffdbd9" : "#ffceed66",
        );
    }
}
const observer = new ResizeObserver(paint);
onMounted(() => observer.observe(canvas.value!));
onBeforeUnmount(() => observer.disconnect());
</script>
<template>
    <div class="sky" aria-hidden="true">
        <canvas ref="canvas" />
        <svg
            viewBox="0 0 9 11"
            shape-rendering="crispEdges"
            v-for="i in 15"
            :key="i"
            :style="{
                left: ((i * 37) % 97) + '%',
                width: i % 3 === 0 ? '27px' : '18px',
                top: ((i * 53) % 66) + '%',
                animationDelay: -i * 0.7 + 's',
            }"
        >
            <path fill="#fffbe2" d="M4 0h1v3h1v1h1v1h2v1H7v1H6v1H5v3H4V8H3V7H2V6H0V5h2V4h1V3h1z" />
            <path fill="#ffd3eb" d="M4 4h1v3H4zM3 5h3v1H3z" />
        </svg>
        <b
            v-for="n in 45"
            :key="'glint' + n"
            :style="{
                left: ((n * 37) % 100) + '%',
                top: 74 + ((n * 13) % 25) + '%',
                width: 6 + (n % 6) * 4 + 'px',
                animationDelay: -n * 0.67 + 's',
            }"
        />
        <div class="shade" :style="{ opacity: wallpaperShade(pointer) }" />
    </div>
</template>
<style scoped>
.sky,
canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    image-rendering: pixelated;
    overflow: hidden;
    pointer-events: none;
}
.shade {
    position: absolute;
    inset: 0;
    background: #030724;
}
@media (prefers-reduced-motion: no-preference) {
    .shade {
        transition: opacity 0.6s ease;
    }
}
svg {
    position: absolute;
    animation: blink 3s steps(4) infinite alternate;
}
b {
    position: absolute;
    height: 3px;
    background: #fff2ea;
    animation: glint 5s steps(8) infinite;
}
@keyframes glint {
    0%,
    100% {
        transform: translateX(-6px) scaleX(0.3);
        opacity: 0;
    }
    50% {
        transform: translateX(6px);
        opacity: 0.8;
    }
}
@keyframes blink {
    to {
        opacity: 0;
    }
}
@media (prefers-reduced-motion: reduce) {
    b,
    svg {
        animation: none;
    }
}
</style>
