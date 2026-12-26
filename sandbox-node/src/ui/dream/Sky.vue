<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref } from 'vue';
const canvas = ref<HTMLCanvasElement>();
// 低分辨率绘制云层和海面，缩放时保留像素边缘。
function paint() {
    const el = canvas.value!;
    const w = (el.width = Math.max(160, Math.round(el.clientWidth / 3)));
    const h = (el.height = Math.max(130, Math.round(el.clientHeight / 3)));
    const ctx = el.getContext('2d')!;
    const horizon = Math.floor(h * 0.73);
    let seed = 98;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    for (const [offset, color] of [
        [0, '#5653bc'],
        [0.29, '#9596fa'],
        [0.59, '#ffbfe0'],
        [0.73, '#ffefd6'],
        [0.731, '#8e8ae9'],
        [0.84, '#8574d2'],
        [1, '#39368e'],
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
        rect(x, y, 1, 1, '#fffbec');
        if (i % 12 === 0) {
            rect(x - 1, y, 3, 1, '#fff');
            rect(x, y - 2, 1, 5, '#fff');
        }
    }
    const moon = w * 0.79;
    for (let y = -15; y <= 15; y++) {
        const r = Math.sqrt(225 - y * y);
        rect(moon - r, 19 + y, 2 * r, 1, '#fff8cc');
    }
    // 沿云团轮廓分层逐列着色。
    for (let i = 0; i < 24; i++) {
        const x = i < 2 ? i * w : random() * w,
            y = i < 2 ? h * 0.36 : h * (0.36 + random() * 0.37);
        const size = i < 2 ? 42 : 5 + random() * 16;
        const lobes = Array.from({ length: 10 }, () => ({
            x: random() * size * 4,
            r: size * (0.2 + random() * 0.8),
        }));
        for (let t = 0; t < 4 * size; t++) {
            const rise = Math.max(
                ...lobes.map((l) => Math.sqrt(Math.max(0, l.r * l.r - (t - l.x) ** 2))),
            );
            if (!rise) continue;
            const left = x + t - size * 2;
            rect(left, y - rise, 1, Math.ceil(rise), '#fff1eb');
            rect(left, y - rise * 0.85 + 1, 1, Math.ceil(rise * 0.85), '#ffcee8');
            rect(left, y - rise * 0.64 + 2, 1, Math.ceil(rise * 0.64), '#dfb6f6');
            rect(left, y - rise * 0.43 + 2, 1, Math.ceil(rise * 0.43), '#bda3ed');
        }
    }
    for (let i = 0; i < w * 3; i++) {
        const y = random() * (h - horizon),
            x = random() * w;
        rect(
            x,
            horizon + y,
            random() * (3 + y * 0.17),
            1,
            Math.abs(x - moon) < 8 + y * 0.45 ? '#ffdbd9' : '#ffceed66',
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
        <i
            v-for="i in 15"
            :key="i"
            :style="{
                left: ((i * 37) % 97) + '%',
                top: ((i * 53) % 90) + '%',
                animationDelay: -i * 0.7 + 's',
            }"
            >✦</i
        >
        <svg viewBox="0 0 38 21" shape-rendering="crispEdges">
            <path
                fill="#524490"
                d="M0 5h4v2h3v3h2V8h2V6h4V4h13v1h4v2h2v3h2v5h-2v2h-4v2H14v-2h-4v-2H7v-2H3v-2H1z"
            />
            <path
                fill="#91eaff"
                d="M2 7h2v2h2v2h5V9h2V7h4V6h11v1h3v2h2v2h1v4h-3v1H13v-1h-2v-2H6v-2H3z"
            />
            <path fill="#fff" d="M14 15h8v-1h12v1h-2v1h-3v1H15zM17 8h5v1h-5z" />
            <path fill="#524490" d="M27 10h2v2h-2zM16 13h2v2h-2z" />
            <path fill="#ff91bc" d="M24 12h3v1h-3z" />
            <path fill="#fff" d="M20 3V1h2v2zm4-1V0h2v2z" />
        </svg>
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
i {
    position: absolute;
    color: white;
    font-style: normal;
    animation: blink 3s steps(4) infinite alternate;
}
svg {
    position: absolute;
    width: 86px;
    bottom: 6%;
    left: 0;
    animation:
        swim 42s linear -9s infinite,
        bob 3s steps(6) infinite alternate;
}
@keyframes swim {
    from {
        left: -90px;
    }
    to {
        left: 100%;
    }
}
@keyframes bob {
    to {
        transform: translateY(-12px);
    }
}
@keyframes blink {
    to {
        opacity: 0;
    }
}
@media (prefers-reduced-motion: reduce) {
    svg,
    i {
        animation: none;
    }
}
</style>
