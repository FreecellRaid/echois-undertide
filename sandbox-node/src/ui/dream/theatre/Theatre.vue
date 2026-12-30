<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { useBroadcast } from "./broadcast.ts";
import SeaCanvas from "./SeaCanvas.vue";
import SceneMorph from "./SceneMorph.vue";
import SeaEffects from "./SeaEffects.vue";
const preview = import.meta.env.DEV;
const props = defineProps<{
    feed: ReturnType<typeof useBroadcast>;
    portraitOnly: boolean;
    hidden: boolean;
}>();
const { role, portrait, calling, scene, sceneUrl, speaking } = props.feed;
const address = computed(() => "dream://scene/" + (scene.value.trim() || "等待场景"));
const reload = ref(0);
const failed = ref(false);
const fallback = ref(false);
const acceleration = ref<InstanceType<typeof SeaCanvas>>();
const artwork = ref<HTMLElement>();
// 在画面外按最近的边缘计算，沿边移动时另一轴仍连续跟随。
function offset(ratio: number) {
    return Math.max(-1, Math.min(1, ratio * 2 - 1)) * 1.2;
}
watch(artwork, (area, _, cleanup) => {
    if (!area) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = 0;
    let pointer: PointerEvent | undefined;
    const target = { x: 0, y: 0 };
    const lag = { x: 0, y: 0 };
    const position = { x: 0, y: 0 };
    const animate = (now: number) => {
        frame = 0;
        if (pointer) {
            const rect = area.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            target.x = offset((pointer.clientX - rect.left) / rect.width);
            target.y = offset((pointer.clientY - rect.top) / rect.height);
            pointer = undefined;
        }
        // 两次平滑跟随产生轻微延迟，连续移动时不会反复重置起步时间。
        const blend = 1 - Math.exp(-Math.max(0, now - last) / 80);
        last = now;
        const settled =
            reduced.matches ||
            (Math.hypot(target.x - position.x, target.y - position.y) < 0.002 &&
                Math.hypot(target.x - lag.x, target.y - lag.y) < 0.002);
        for (const axis of ["x", "y"] as const) {
            lag[axis] += (target[axis] - lag[axis]) * blend;
            position[axis] += (lag[axis] - position[axis]) * blend;
            if (settled) position[axis] = lag[axis] = target[axis];
        }
        if (acceleration.value) acceleration.value.move(position.x / 100, position.y / 100);
        else area.style.setProperty("--parallax", position.x + "%, " + position.y + "%");
        if (!settled) frame = requestAnimationFrame(animate);
    };
    const followPointer = (event: PointerEvent) => {
        if (event.pointerType !== "mouse" || reduced.matches) return;
        pointer = event;
        if (frame) return;
        last = performance.now();
        frame = requestAnimationFrame(animate);
    };
    window.addEventListener("pointermove", followPointer, { capture: true, passive: true });
    cleanup(() => {
        window.removeEventListener("pointermove", followPointer, true);
        cancelAnimationFrame(frame);
    });
});
const figure = ref<HTMLElement>();
let jump: Animation | undefined;
function bounce() {
    jump?.cancel();
    if (!figure.value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    jump = figure.value.animate(
        [
            { transform: "translateY(0)", easing: "ease-out" },
            { transform: "translateY(-6%)", offset: 0.42, easing: "ease-in" },
            { transform: "translateY(0)", offset: 0.78, easing: "ease-out" },
            { transform: "translateY(-1%)", offset: 0.89, easing: "ease-in" },
            { transform: "translateY(0)" },
        ],
        380,
    );
}
// 等立绘节点就绪后再跳，避免切角时在空白的加载阶段播放。
watch(figure, bounce, { flush: "post" });
</script>
<template>
    <div v-if="portraitOnly" class="portrait" :class="{ speaking }">
        <div
            v-if="portrait"
            :key="role"
            ref="figure"
            class="figure"
            role="button"
            tabindex="0"
            :aria-label="portrait + '，点击跳跃'"
            @click="bounce"
            @keydown.enter.prevent="bounce"
            @keydown.space.prevent="bounce"
        >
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
        <div class="address scene-address">
            <span>地址</span>
            <div :title="address">
                <svg
                    width="18"
                    height="18"
                    viewBox="0 0 18 18"
                    aria-hidden="true"
                    shape-rendering="crispEdges"
                >
                    <path
                        fill="#244581"
                        d="M6 1h6v1h2v2h2v2h1v6h-1v2h-2v2h-2v1H6v-1H4v-2H2v-2H1V6h1V4h2V2h2z"
                    />
                    <path fill="#5ecfff" d="M6 2h6v1h2v2h1v2h1v4h-1v2h-2v2H6v-1H4v-2H3V6h1V4h2z" />
                    <path
                        fill="#168764"
                        d="M4 5h3V3h4v2H9v2H7v2H5v3H3V6h1zm7 3h4v3h-2v3h-2v-2H9v-2h2z"
                    />
                    <path fill="#fff" d="M4 4h2v2H4zm2-1h2v1H6z" /></svg
                >{{ address }}
            </div>
            <button
                type="button"
                title="刷新场景图"
                aria-label="刷新场景图"
                :disabled="!sceneUrl"
                @click="reload++"
            >
                <svg
                    width="18"
                    height="18"
                    viewBox="0 0 18 18"
                    aria-hidden="true"
                    shape-rendering="crispEdges"
                >
                    <path
                        fill="#147361"
                        d="M2 8V5h2V3h2V2h6v1h2V1h2v6h-6V5h2V4H6v1H5v1H4v2zm14 2v3h-2v2h-2v1H6v-1H4v2H2v-6h6v2H6v1h6v-1h1v-1h1v-2z"
                    />
                </svg>
            </button>
        </div>
        <div
            v-if="!hidden"
            class="artwork"
            ref="artwork"
            role="group"
            :aria-label="scene || '等待场景'"
        >
            <SeaCanvas
                v-if="sceneUrl && !fallback"
                ref="acceleration"
                :src="sceneUrl"
                :name="scene"
                :reload="reload"
                @fallback="fallback = true"
            />
            <template v-else>
                <SceneMorph
                    :src="sceneUrl"
                    :name="scene"
                    :reload="reload"
                    @failed="failed = $event"
                />
                <SeaEffects :name="scene" />
            </template>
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
    grid-template: auto minmax(0, 1fr) / minmax(0, 1fr);
    align-items: stretch;
    justify-items: stretch;
    box-shadow: none;
}
.scene-address {
    padding: 4px 3px;
    color: var(--ink);
    background: var(--paper);
    border-top: 1px solid white;
    gap: 6px;
}
.scene-address::before {
    content: "";
    width: 3px;
    height: 22px;
    box-shadow:
        inset 1px 1px white,
        inset -1px -1px #958bad;
}
.scene-address div {
    user-select: text;
    cursor: text;
}
.scene-address div svg {
    vertical-align: middle;
    margin-right: 6px;
}
.scene-address button {
    display: grid;
    place-items: center;
    width: 32px;
    height: 30px;
    border: 0;
    border-radius: 0;
    background: var(--paper);
    box-shadow: var(--raised);
}
.scene-address button:active {
    box-shadow: var(--well);
}
.scene-address button:disabled {
    opacity: 0.5;
}
.artwork {
    position: relative;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: #090d42;
    container-type: size;
}
.artwork .scene {
    left: min(4.6875cqw, 8.3333cqh);
    width: calc(100% - min(10.375cqw, 18.4444cqh));
}
@media (prefers-reduced-motion: no-preference) {
    .artwork .scene {
        transform: translate(var(--parallax, 0%, 0%)) scale(1.03);
    }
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
    cursor: pointer;
    filter: brightness(0.55) saturate(0.65);
    transition: filter 0.35s;
}
.speaking .figure {
    filter: brightness(1.07) drop-shadow(0 0 14px #fff7db88);
}
.portrait b {
    pointer-events: none;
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
