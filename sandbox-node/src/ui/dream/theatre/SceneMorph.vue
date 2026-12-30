<script setup lang="ts">
import { computed, onUnmounted, ref, useId, watch } from "vue";

const props = defineProps<{ src: string; name: string; reload: number }>();
const emit = defineEmits<{ failed: [value: boolean] }>();
const id = useId();
// Firefox 对大幅 SVG 噪声位移逐帧处理开销很高。用相互扩散的水纹揭开新图。
const ripple = CSS.supports("-moz-appearance", "none");
const layer = ref<HTMLDivElement>();
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
type Picture = { key: number; src: string };
const current = ref<Picture>();
const incoming = ref<Picture>();
const pictures = computed(() => [current.value, incoming.value].filter((p): p is Picture => !!p));
const progress = ref(0);
const morphing = ref(false);
const span = ref(1);
const swell = computed(() => Math.sin(Math.PI * progress.value));
const displacement = computed(() => span.value * 0.31 * swell.value);
const reveal = computed(() => {
    const radius = progress.value * 115;
    return ["22% 38%", "73% 62%", "55% 12%", "35% 94%"]
        .map(
            (center) =>
                `radial-gradient(ellipse farthest-corner at ${center}, #000 ${radius - 15}%, transparent ${radius}%)`,
        )
        .join(",");
});
let sequence = 0;
let frame = 0;

function finish() {
    cancelAnimationFrame(frame);
    current.value = incoming.value;
    incoming.value = undefined;
    morphing.value = false;
}

watch(
    () => [props.src, props.reload] as const,
    ([src, reload], previous) => {
        // 连续切换时保留已载入的主画面，过期请求不参与下一次转场。
        if (morphing.value && progress.value >= 0.5) finish();
        cancelAnimationFrame(frame);
        morphing.value = false;
        incoming.value = undefined;
        emit("failed", false);
        if (!src) current.value = undefined;
        else if (current.value?.src !== src || reload !== previous?.[1])
            incoming.value = { key: ++sequence, src };
    },
    { immediate: true },
);

function loaded(key: number) {
    if (key !== incoming.value?.key || morphing.value) return;
    if (
        !current.value ||
        current.value.src === props.src ||
        reduced.matches ||
        !layer.value?.clientWidth
    ) {
        finish();
        return;
    }
    // SVG 噪声频率按像素计算，让不同尺寸的窗口都有几块宽阔的波纹。
    span.value = Math.max(1, Math.min(layer.value.clientWidth, layer.value.clientHeight));
    progress.value = 0;
    morphing.value = true;
    const start = performance.now();
    function step(now: number) {
        const t = Math.max(0, (now - start) / 1100);
        if (t >= 1 || reduced.matches) return finish();
        progress.value = t * t * (3 - 2 * t);
        frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
}

function failed(key: number) {
    if (key !== incoming.value?.key) return;
    incoming.value = current.value = undefined;
    emit("failed", true);
}

onUnmounted(() => cancelAnimationFrame(frame));
</script>

<template>
    <div class="scene" ref="layer">
        <!-- 直接过滤宿主解析的 img，跨域素材也无需读取像素或重新请求。 -->
        <svg v-if="morphing && !ripple" width="0" height="0" aria-hidden="true">
            <defs>
                <filter
                    v-for="side in ['out', 'in']"
                    :key="side"
                    :id="id + side"
                    primitiveUnits="userSpaceOnUse"
                    color-interpolation-filters="sRGB"
                    x="0"
                    y="0"
                    width="100%"
                    height="100%"
                >
                    <feTurbulence
                        type="fractalNoise"
                        :baseFrequency="2.6 / span"
                        numOctaves="3"
                        seed="17"
                        result="flow"
                    />
                    <feDisplacementMap
                        in="SourceGraphic"
                        in2="flow"
                        xChannelSelector="R"
                        yChannelSelector="G"
                        :scale="side === 'in' ? -displacement : displacement"
                        result="warped"
                    />
                    <template v-if="side === 'in'">
                        <feColorMatrix
                            in="flow"
                            type="matrix"
                            :values="
                                '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 5 0 ' + (6 * progress - 5)
                            "
                            result="reveal"
                        />
                        <feComposite in="warped" in2="reveal" operator="in" />
                    </template>
                </filter>
            </defs>
        </svg>
        <img
            v-for="picture in pictures"
            :key="picture.key"
            :src="picture.src"
            :alt="name"
            :style="{
                visibility: !morphing && picture === incoming ? 'hidden' : 'visible',
                maskImage: ripple && morphing && picture === incoming ? reveal : undefined,
                filter:
                    morphing && !ripple
                        ? 'url(#' + id + (picture === incoming ? 'in' : 'out') + ')'
                        : undefined,
                transform: morphing ? 'scale(' + (1 + swell * 0.18) + ')' : undefined,
            }"
            @load="loaded(picture.key)"
            @error="failed(picture.key)"
        />
    </div>
</template>

<style scoped>
.scene {
    position: absolute;
    inset: 0;
    overflow: hidden;
}
img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
}
</style>
