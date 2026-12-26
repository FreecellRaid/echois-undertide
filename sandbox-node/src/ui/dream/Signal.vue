<script setup lang="ts">
import { ref } from "vue";
const paused = ref(false);
</script>
<template>
    <button
        class="wave"
        :class="{ paused }"
        :aria-pressed="paused"
        title="暂停 / 恢复波形动画"
        @click="paused = !paused"
    >
        <span>{{ paused ? "Ⅱ" : "▶" }} FM 98.0</span>
        <div>
            <i
                v-for="n in 28"
                :key="n"
                :style="{
                    animationDelay: -n * 0.37 + 's',
                    animationDuration: 0.6 + (n % 7) * 0.13 + 's',
                }"
            />
        </div>
    </button>
</template>
<style scoped>
.wave,
.wave:enabled:hover {
    font: 14px Silkscreen;
    color: #abffe6;
    background: #29244e;
    box-shadow: var(--well);
    margin: 5px;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 7px 9px;
}
.wave div {
    display: flex;
    align-items: end;
    gap: 2px;
    width: 100%;
    flex: 1;
}
i {
    flex: 1;
    height: 100%;
    background: linear-gradient(#ff87d3, #ddd4ff, #68ffdc);
    mask: repeating-linear-gradient(0deg, black 0 3px, transparent 3px 4px);
    animation: beat 1s steps(8) infinite alternate;
    transform-origin: bottom;
}
.paused i {
    animation-play-state: paused;
}
@keyframes beat {
    from {
        transform: scaleY(0.12);
    }
    to {
        transform: scaleY(1);
    }
}
@media (prefers-reduced-motion: reduce) {
    i {
        animation-play-state: paused;
    }
}
</style>
