<script setup lang="ts">
import { ref, watch } from "vue";
import type { useBroadcast } from "./broadcast.ts";
import sea from "echois-image:images/dream-sea.webp";
const preview = import.meta.env.DEV;
const props = defineProps<{ feed: ReturnType<typeof useBroadcast>; portraitOnly: boolean }>();
const { portrait, calling, scene, sceneUrl, speaking } = props.feed;
const failed = ref(false);
watch(sceneUrl, () => (failed.value = false));
</script>
<template>
    <div v-if="portraitOnly" class="portrait" :class="{ speaking }">
        <div v-if="portrait" class="figure">
            <img
                v-if="preview"
                class="sample"
                src="../../../../dev/dream-portrait.svg"
                alt="本地示例立绘"
            />
            <character v-else :key="portrait" :name="portrait" mode="full"></character>
        </div>
        <div v-else-if="calling" class="calling" role="status">
            <svg viewBox="0 0 48 48" shape-rendering="crispEdges" aria-hidden="true">
                <path
                    class="pulse"
                    d="M16 1h16v2h5v3h5v5h3v5h2v16h-2v5h-3v5h-5v3h-5v2H16v-2h-5v-3H6v-5H3v-5H1V16h2v-5h3V6h5V3h5z"
                />
                <path
                    fill="#261c61"
                    d="M18 6h12v2h5v3h3v4h3v5h1v10h-2v5h-3v3h-4v3H15v-3h-4v-3H8v-5H6V18h2v-4h3v-4h4V8h3z"
                />
                <path
                    fill="#91f4ee"
                    d="M18 6h12v2h5v3h3v4h2v5h1v8h-2v5h-3v3h-4v2H16v-2h-4v-3H9v-5H7V18h2v-4h3v-4h4V8h2z"
                />
                <path
                    fill="#284376"
                    d="M15 13h5v2h1v3h1v2h-2v2h-1v2h2v2h2v1h2v-2h2v-2h3v1h3v2h1v4h-2v2h-6v-1h-4v-2h-3v-2h-2v-3h-2v-4h-1v-5h1z"
                />
                <path fill="#284376" d="M25 13h4v1h2v2h2v5h-2v-4h-2v-2h-4zm0 4h3v1h1v3h-2v-2h-2z" />
            </svg>
            <span>呼叫中<span class="dots" aria-hidden="true">...</span></span>
        </div>
        <span v-else role="status">正在连接…</span>
        <b v-if="portrait" :title="portrait">{{ portrait }}</b>
    </div>
    <div v-else class="theatre">
        <div class="artwork">
            <img
                v-if="sceneUrl"
                v-show="!failed"
                :key="sceneUrl"
                class="scene"
                :src="sceneUrl"
                :alt="scene"
                @load="failed = false"
                @error="failed = true"
            />
            <img class="sea" :src="sea" alt="" draggable="false" />
            <strong v-for="i in 4" :key="i" :aria-hidden="i !== 1" :title="scene">
                {{ scene || "等待场景" }}
            </strong>
            <span v-if="!sceneUrl || failed" class="scene-status" role="status">
                {{ failed ? "场景图加载失败" : "未设置场景图" }}
            </span>
        </div>
    </div>
</template>
<style scoped>
.portrait,
.theatre {
    position: relative;
    display: grid;
    place-items: center;
    min-height: 0;
    flex: 1;
    overflow: hidden;
    color: white;
    box-shadow: var(--well);
}
.portrait {
    background: linear-gradient(160deg, #352969, #877ed2 55%, #f7bcca);
}
.theatre {
    container-type: size;
    background: #0019ff;
}
.artwork {
    position: relative;
    width: min(100cqw, 177.778cqh);
    aspect-ratio: 16 / 9;
    background: #090d42;
    container-type: inline-size;
}
.artwork .scene {
    left: 4.6875%;
    width: 89.625%;
}
.artwork .sea {
    object-fit: fill;
    pointer-events: none;
}
.artwork strong {
    position: absolute;
    max-width: 31%;
    font: normal clamp(12px, 3.875cqw, 62px) / 1.15 var(--serif);
    text-shadow: 1px 1px 2px #07093c99;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.artwork strong::before {
    content: "■";
}
.artwork strong:nth-of-type(1) {
    left: 2.3%;
    top: 5%;
}
.artwork strong:nth-of-type(2) {
    left: 23%;
    top: 76%;
}
.artwork strong:nth-of-type(3) {
    left: 67%;
    top: 7%;
}
.artwork strong:nth-of-type(4) {
    left: 65.3%;
    top: 85%;
}
.scene-status {
    position: absolute;
    left: 50%;
    top: 55%;
    transform: translate(-50%, -50%);
    background: #0a103d;
    padding: 4px 8px;
    white-space: nowrap;
    font-size: clamp(12px, 2cqw, 18px);
}
.figure,
img,
character {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: grid;
    place-items: center;
    object-fit: cover;
}
.sample {
    object-fit: contain;
    image-rendering: pixelated;
}
.figure {
    filter: brightness(0.55) saturate(0.65);
    transition: filter 0.35s;
}
.speaking .figure {
    filter: brightness(1.07) drop-shadow(0 0 14px #fff7db88);
}
.portrait b {
    position: absolute;
    background: #211849df;

    left: 8px;
    top: 8px;
    max-width: calc(100% - 16px);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    padding: 3px 8px;
}
.portrait b::before {
    content: "";
    display: inline-block;
    width: 8px;
    height: 8px;
    margin-right: 6px;
    border: 1px solid currentColor;
}
.speaking b::before {
    background: currentColor;
}
.calling {
    display: grid;
    justify-items: center;
    gap: 8px;
    text-shadow: 2px 2px #392774;
    letter-spacing: 2px;
}
.calling svg {
    width: clamp(68px, 12vh, 112px);
}
.pulse {
    fill: none;
    stroke: #c4ffff;
    transform-origin: center;
    animation: ring 1.8s steps(5) infinite;
}
.dots {
    position: absolute;
    overflow: hidden;
    width: 2em;
    text-align: left;
    animation: dial 1.6s steps(4) infinite;
}
@keyframes ring {
    from {
        transform: scale(0.8);
    }
    to {
        opacity: 0;
    }
}
@keyframes dial {
    from {
        width: 0;
    }
}
@media (prefers-reduced-motion: reduce) {
    .pulse,
    .dots {
        animation: none;
    }
}
.speaking b {
    color: #fff5a5;
}
</style>
