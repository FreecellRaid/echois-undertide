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
        <svg viewBox="0 0 72 48" shape-rendering="crispEdges" aria-hidden="true">
            <path
                fill="#719c91"
                d="M18 42h36v2H18zM12 40h4v2h-4zm45 0h5v2h-5zM8 12h2v2h2v2h-2v2H8v-2H6v-2h2zm52 14h2v2h2v2h-2v2h-2v-2h-2v-2h2z"
            />
            <g class="bunny">
                <path
                    fill="#273e54"
                    d="M23 19V8h2V5h7v3h2v8h4V8h2V4h7v2h2v13h3v4h2v10h-2v3h-4v5h-3v2h-8v-2h-3v2h-8v-2h-2v-5h-4v-3h-2V23h2v-4z"
                />
                <path
                    fill="#fffdeb"
                    d="M25 21V8h2V7h3v2h2v9h8V9h2V6h3v2h2v13h3v3h2v8h-2v2h-5v2h1v4h-7v-2h-7v2h-6v-4h2v-2h-6v-2h-2v-8h2v-3z"
                />
                <path fill="#ffaabb" d="M27 10h3v8h-3zm15 0h3v8h-3zM23 29h5v2h-5zm21 0h5v2h-5z" />
                <path
                    class="eyes"
                    v-if="mood === 'idle' || mood === 'feed'"
                    fill="#263951"
                    d="M27 24h3v5h-3zm15 0h3v5h-3z"
                />
                <path v-else fill="#263951" d="M26 27h5v2h-5zm15 0h5v2h-5z" />
                <path fill="#263951" d="M33 29h2v2h2v-2h2v2h-2v1h-2v-1h-2z" />
                <path fill="#95baff" d="M29 34h14v2H29zm2 2h4v2h-4z" />
            </g>
            <path
                v-if="mood === 'love'"
                class="heart"
                fill="#f16389"
                d="M53 8h4V6h4v2h2V6h4v2h2v5h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h-2V8z"
            />
            <path
                v-if="mood === 'feed'"
                class="heart"
                fill="#ce814b"
                stroke="#573e36"
                d="M49 27h7v2h2v6h-2v2h-7v-2h-2v-6h2zm2 2v2m4 1v2m-5-1v2"
            />
            <path
                v-if="mood === 'sleep'"
                fill="#36556b"
                d="M53 14h6v2h-2v2h-2v1h4v2h-6v-3h2v-2h-2zM60 4h8v2h-2v2h-2v2h4v2h-8v-2h2V8h2V6h-4z"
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
    background: repeating-linear-gradient(#b3dec4 0 2px, #a6d7bc 2px 3px);
}
.lcd.sleep {
    background: #89a8c3;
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
    transform: translateY(2px);
}
.eyes {
    transform-origin: center;
    transform-box: fill-box;
    animation: eyes 4s steps(1) infinite;
}
.heart,
.love .bunny,
.feed .bunny {
    animation: hop 0.52s steps(3) infinite;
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
    background: #ffd6e8;
    font-size: 13px;
}
.controls button:active {
    box-shadow: var(--well);
}
@keyframes hop {
    50% {
        transform: translateY(-3px);
    }
}
@keyframes eyes {
    94% {
        transform: scaleY(0.2);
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
