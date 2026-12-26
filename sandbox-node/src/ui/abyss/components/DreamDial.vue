<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { usePanelView } from "../../../composables/panel.ts";
import labels from "../../../resources/labels.json" with { type: "json" };

const { progress } = usePanelView();
const marks = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
const pointer = computed(
    () => Math.max(0, Math.floor(Number(progress.value.dreamPointer) || 0)) % 12,
);
const minuteAngle = -40;
// 跨过 XII 时沿较短的方向转动，避免跳回一整圈。
const dialAngle = ref(minuteAngle - pointer.value * 30);
watch(pointer, (next, previous) => {
    const delta = next - previous;
    dialAngle.value -= (delta > 6 ? delta - 12 : delta < -6 ? delta + 12 : delta) * 30;
});
</script>

<template>
    <svg
        class="dream-dial"
        viewBox="0 0 395 395"
        role="img"
        :aria-label="labels.dreamPointer + ' ' + pointer"
    >
        <g transform="translate(316 316)" fill="currentColor">
            <g class="face" :style="{ transform: 'rotate(' + dialAngle + 'deg)' }">
                <g fill="none" stroke="currentColor">
                    <circle r="309" stroke-width="1" />
                    <circle r="303" stroke-width="3" />
                    <circle r="284" stroke-width="2" />
                    <path
                        v-for="i in 60"
                        :key="i"
                        :transform="'rotate(' + i * 6 + ')'"
                        d="M0 -284V-303"
                        :stroke-width="i % 5 ? 1.6 : 4"
                    />
                </g>
                <g v-for="(mark, i) in marks" :key="mark" :transform="'rotate(' + i * 30 + ')'">
                    <path d="M-8 -302H8L0 -286Z" />
                    <text transform="translate(0 -222) scale(.66 1)" text-anchor="middle">
                        {{ mark }}
                    </text>
                    <path
                        transform="rotate(15)"
                        d="M0 -258Q1 -247 8 -246Q1 -245 0 -234Q-1 -245 -8 -246Q-1 -247 0 -258Z"
                    />
                </g>
                <!-- 短针始终随 XII 一起转动。 -->
                <path
                    d="M-5 0V-33Q-19 -60 -4 -111L-9 -118L-3 -122L0 -159L3 -122L9 -118L4 -111Q19 -60 5 -33V0Z"
                />
            </g>
            <g :transform="'rotate(' + minuteAngle + ')'">
                <path
                    d="M-4 0L-3 -137L-9 -145L-5 -148L-11 -157L-5 -155L0 -208L5 -155L11 -157L5 -148L9 -145L3 -137L4 0Z"
                />
            </g>
            <circle r="17" />
            <circle r="9" fill="var(--paper)" />
        </g>
    </svg>
</template>

<style scoped>
.dream-dial {
    position: absolute;
    /* 轴心外留出 1/4 半径，斜放后由画面边缘裁切表盘。 */
    right: -125px;
    bottom: -125px;
    width: 625px;
    height: 625px;
    transform-origin: 80% 80%;
    transform: translate(-18px, -18px) perspective(1050px) rotateZ(-18deg) rotateX(33deg)
        rotateZ(18deg);
    z-index: 30;
    pointer-events: none;
    user-select: none;
    color: var(--ink);
    opacity: 0.32;
    /* 在底部操作区减淡墨色。 */
    mask-image: linear-gradient(black 46%, #0005 64%, #0005 74%, black 80%);
}
.face {
    transform-origin: 0 0;
    transition: transform 850ms cubic-bezier(0.22, 0.75, 0.25, 1);
}
text {
    font:
        bold 66px "Times New Roman",
        serif;
    letter-spacing: -2px;
}
@media (prefers-reduced-motion: reduce) {
    .face {
        transition: none;
    }
}
</style>
