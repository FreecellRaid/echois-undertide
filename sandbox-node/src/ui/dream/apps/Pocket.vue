<script setup lang="ts">
import { ref, onBeforeUnmount } from "vue";
const mood = ref("idle");
let timeout: number;
function play(action: string) {
    clearTimeout(timeout);
    mood.value = action;
    if (action !== "sleep") timeout = window.setTimeout(() => (mood.value = "idle"), 2300);
}
onBeforeUnmount(() => clearTimeout(timeout));
</script>
<template>
    <button class="lcd" :class="mood" @click="play('love')" title="摸摸小眠" aria-label="摸摸小眠">
        <svg
            viewBox="0 0 40 24"
            shape-rendering="crispEdges"
            fill="currentColor"
            aria-hidden="true"
        >
            <path d="M3 21h2v1H3zm4 0h26v1H7zm28 0h2v1h-2z" />
            <g class="bunny">
                <path
                    fill-rule="evenodd"
                    d="M13 10V5h1V4h3v1h1v4h4V5h1V4h3v1h1v5h1v2h1v5h-1v1h-2v2h-5v-1h-2v1h-5v-2h-2v-1h-1v-5h1v-2z
                    M14 11V5h3v5h6V5h3v6h1v1h1v5h-3v2h-3v-1h-4v1h-3v-2h-3v-5h1v-1z"
                />
                <path
                    class="eyes"
                    v-if="mood === 'idle' || mood === 'feed'"
                    d="M15 13h2v2h-2zm8 0h2v2h-2z"
                />
                <path v-else d="M14 14h3v1h-3zm9 0h3v1h-3z" />
                <path d="M18 15h1v1h2v-1h1v1h-1v1h-2v-1h-1z" />
            </g>
            <path
                v-if="mood === 'love'"
                class="heart"
                d="M31 6h2v1h1V6h2v1h1v2h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1V9h-1V7h1z"
            />
            <path
                v-if="mood === 'feed'"
                class="heart"
                d="M32 13h2v-2h2v1h-1v1h2v4h-1v1h-4v-1h-1v-4h1z"
            />
            <path
                v-if="mood === 'sleep'"
                d="M29 7h3v1h-1v1h1v1h-3V9h1V8h-1zm4-6h5v1h-1v1h-1v1h-1v1h3v1h-5V5h1V4h1V3h1V2h-3z"
            />
        </svg>
    </button>
    <div class="controls">
        <button @click="play('feed')">投喂</button><button @click="play('love')">摸摸</button
        ><button @click="play(mood === 'sleep' ? 'idle' : 'sleep')">
            {{ mood === "sleep" ? "唤醒" : "睡觉" }}
        </button>
    </div>
</template>
<style scoped>
.lcd {
    margin: 6px 4px 0;
    box-shadow: var(--well);
    flex: 1;
    min-height: 0;
    background: #c2d292;
    color: #293c2c;
    padding: 0;
}
svg {
    height: 100%;
    width: 100%;
    display: block;
}
.bunny {
    animation: hop 2.8s steps(2) infinite;
}
.sleep .bunny {
    animation: none;
    transform: translateY(1px);
}
.eyes {
    transform-origin: center;
    transform-box: fill-box;
    animation: eyes 4s steps(1) infinite;
}
.heart,
.love .bunny,
.feed .bunny {
    animation: hop 0.52s steps(2) infinite;
}
.controls {
    display: flex;
    gap: 4px;
    padding: 5px 3px;
}
.controls button {
    flex: 1;
    box-shadow: var(--raised);
    padding: 4px 0;
    background: #e1dafb;
    font-size: var(--dream-size);
}
.controls button:active {
    box-shadow: var(--well);
}
@keyframes hop {
    50% {
        transform: translateY(-2px);
    }
}
@keyframes eyes {
    94% {
        transform: scaleY(0);
    }
    98% {
        transform: none;
    }
}
@media (prefers-reduced-motion: reduce) {
    .lcd * {
        animation: none;
    }
}
</style>
