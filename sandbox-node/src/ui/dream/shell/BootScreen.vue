<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";

const emit = defineEmits<{ done: [] }>();
const checks = [
    [1000, "Primary Master", "DREAM-98 HDD"],
    [1300, "Primary Slave", "TIDAL POOL"],
    [1600, "Secondary Master", "ECHO CD-ROM"],
    [1900, "Secondary Slave", "DEEP SEA MODEM"],
] as const;
const playbackRate = 1.75;
const elapsed = ref(0);
const memory = computed(() => Math.min(64, Math.floor(elapsed.value / 14)) * 1024);
let timer: number;
function skip(event: KeyboardEvent) {
    if (event.key === "Escape" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        emit("done");
    }
}
onMounted(() => {
    const start = performance.now();
    timer = window.setInterval(() => {
        elapsed.value = (performance.now() - start) * playbackRate;
        if (elapsed.value >= 3100) emit("done");
    }, 24);
    window.addEventListener("keydown", skip);
});
onUnmounted(() => {
    clearInterval(timer);
    window.removeEventListener("keydown", skip);
});
</script>
<template>
    <div class="boot" @click="emit('done')">
        <section aria-hidden="true">
            <header>
                <svg viewBox="0 0 40 32" shape-rendering="crispEdges" fill="currentColor">
                    <path
                        fill="#ffdf75"
                        d="M16 1h8v2h4v3h3v4h2v5h-7v-2h-5v-2h-6v2H9v2H7v-5h2V6h3V3h4z"
                    />
                    <path
                        id="crest"
                        d="M0 18h6v-2h6v-2h6v2h5v2h6v-2h6v-2h5v3h-4v2h-6v2h-8v-2h-5v-2h-4v2H7v2H0z"
                    />
                    <use href="#crest" y="5" />
                    <use href="#crest" y="10" />
                </svg>
                <div><strong>UNDERTIDE BIOS</strong> v1.98<br />Dream Systems, Inc. (C) 1998</div>
            </header>
            <div v-if="elapsed >= 180" class="block">
                <div>CPU : DREAM/98 at 233 MHz</div>
                <div>Memory Test : {{ memory }}K <b v-if="memory === 65536">OK</b></div>
            </div>
            <div class="block">
                <template v-for="[at, device, label] in checks" :key="device">
                    <div v-if="elapsed >= at" class="device">
                        <span>{{ device }}</span
                        ><span>: {{ label }}</span>
                    </div>
                </template>
            </div>
            <div v-if="elapsed >= 2250" class="start">
                Starting Dream 98<span>{{
                    ".".repeat(Math.min(3, 1 + Math.floor((elapsed - 2250) / 210)))
                }}</span>
            </div>
            <i></i>
        </section>
        <button type="button" aria-label="跳过梦境 98 开机动画">Press <b>ESC</b> to skip</button>
    </div>
</template>
<style scoped>
.boot {
    position: fixed;
    inset: 0;
    z-index: 1;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 4vmin 5vmin;
    background: #030408;
    color: #cccdd6;
    font:
        clamp(12px, min(2.8vw, 4vh), 24px)/1.22 "Courier New",
        monospace;
    font-weight: bold;
    cursor: pointer;
    user-select: none;
}
section {
    flex: 1;
    overflow: hidden;
    width: 100%;
}
header {
    display: flex;
    gap: 1em;
    align-items: center;
    color: #eeeef6;
}
svg {
    width: 4em;
    color: #62dce9;
    flex: none;
}
strong,
.start {
    color: #fff;
}
.block,
.start {
    margin-top: 1em;
}
.device {
    display: grid;
    grid-template-columns: 18ch auto;
}
b {
    color: #62dce9;
}
i {
    display: block;
    width: 1ch;
    height: 0.16em;
    margin-top: 0.85em;
    background: white;
    animation: blink 0.52s step-end infinite;
}
@keyframes blink {
    50% {
        opacity: 0;
    }
}
button {
    cursor: pointer;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
}
@media (max-height: 350px) {
    .block,
    .start {
        margin-top: 0.4em;
    }
}
</style>
