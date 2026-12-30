<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";
import sprites from "echois-image:images/dream-fish.png";
import { layers, paintSea } from "./layers.ts";
import { seaRenderer } from "./seaRenderer.ts";

const props = defineProps<{ src: string; name: string; reload: number }>();
const emit = defineEmits<{ fallback: [] }>();
const canvas = ref<HTMLCanvasElement>();
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let renderer: ReturnType<typeof seaRenderer> | undefined;
let frame = 0,
    stopped = false,
    ready = false,
    next = 0,
    x = 0,
    y = 0,
    moved = false;
let observer: ResizeObserver | undefined;
defineExpose({
    move(a: number, b: number) {
        x = a;
        y = b;
        moved = true;
    },
});

// 宿主替换 img.src 得到的跨域图片不能直接上传到 WebGL。
async function image(src: string) {
    const local = import.meta.env.DEV || src.startsWith("data:") || src.startsWith("blob:");
    const url = local ? src : URL.createObjectURL(new Blob([await EI.loadAsset(src)]));
    try {
        const img = new Image();
        img.src = url;
        await img.decode();
        return img;
    } finally {
        if (!local) URL.revokeObjectURL(url);
    }
}
function fallback() {
    if (stopped) return;
    stopped = true;
    emit("fallback");
}
function render(now: number) {
    if (stopped || !renderer) return;
    if (ready && !document.hidden && (moved || renderer.transitioning(now) || now >= next)) {
        try {
            renderer.draw(now, props.name, x, y);
        } catch {
            fallback();
            return;
        }
        moved = false;
        next = Math.max(next + 1000 / 30, now + 1);
        if (next > now + 1000 / 30) next = now + 1000 / 30;
    }
    frame = requestAnimationFrame(render);
}
let version = 0,
    previous = "";
async function load() {
    const id = ++version,
        src = props.src;
    try {
        const picture = await image(src);
        if (stopped || id !== version) return;
        renderer!.picture(picture, reduced.matches || src === previous);
        previous = src;
    } catch {
        if (id === version) fallback();
    }
}
watch(
    () => [props.src, props.reload] as const,
    () => {
        if (renderer) void load();
    },
);
onMounted(async () => {
    const el = canvas.value!;
    try {
        renderer = seaRenderer(el);
        void load();
        const [fish, ...images] = await Promise.all([sprites, ...layers].map(image));
        if (stopped) return;
        renderer.fish(fish);
        const mask = document.createElement("canvas");
        observer = new ResizeObserver(([{ contentRect: r }]) => {
            if (stopped || !r.width || !r.height) return;
            const density = Math.min(devicePixelRatio, 1920 / Math.max(r.width, r.height));
            el.width = mask.width = Math.round(r.width * density);
            el.height = mask.height = Math.round(r.height * density);
            try {
                paintSea(mask, images);
                renderer!.mask(mask);
                ready = true;
            } catch {
                fallback();
            }
        });
        observer.observe(el);
        frame = requestAnimationFrame(render);
    } catch {
        fallback();
    }
});
onUnmounted(() => {
    stopped = true;
    observer?.disconnect();
    cancelAnimationFrame(frame);
    renderer?.dispose();
});
</script>
<template>
    <canvas ref="canvas" :title="name" role="img" :aria-label="name" @webglcontextlost="fallback" />
</template>
<style scoped>
canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
}
</style>
