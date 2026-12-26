<script setup lang="ts">
import { ref, watchPostEffect } from "vue";
const props = defineProps<{ actor: string; entered: boolean }>();
defineEmits<{ confirm: [] }>();
const dialog = ref<HTMLDialogElement>();
watchPostEffect(() => {
    const el = dialog.value;
    if (!el) return;
    if (!props.actor) el.close();
    else if (!el.open) el.showModal();
});
</script>
<template>
    <dialog
        ref="dialog"
        aria-labelledby="signal"
        class="signal"
        :class="{ entered }"
        @cancel.prevent
        @keydown.esc.prevent
    >
        <header>
            <span id="signal">{{ actor }} · {{ entered ? "心境" : "渗透" }}</span
            ><span>CH. 03 ▮▮▮</span>
        </header>
        <section v-if="actor && !entered" class="warning">
            <svg viewBox="0 0 50 30" shape-rendering="crispEdges" aria-hidden="true">
                <path
                    fill="currentColor"
                    d="M1 14h4v-3h4V8h5V5h6V3h10v2h6v3h5v3h4v3h4v2h-4v3h-4v3h-5v3h-6v2H20v-2h-6v-3H9v-3H5v-3H1z"
                />
                <path fill="#170d1b" d="M16 9h3V6h12v3h3v12h-3v3H19v-3h-3z" />
                <path fill="currentColor" d="M24 8h2v14h-2zm-5 2h3v3h-3z" />
            </svg>
            <h2>潮水正在涌来</h2>
            <p>{{ actor }} 的潮汐池已触发渗透。</p>
            <div class="confirm">
                <button autofocus @click="$emit('confirm')">确认</button>
                <button @click="$emit('confirm')">确认</button>
            </div>
        </section>
        <div id="infiltration-page"></div>
    </dialog>
</template>
<style scoped>
.signal {
    position: fixed;
    inset: 0;
    margin: auto;
    padding: 4px;
    width: min(424px, 94vw);
    max-height: 94vh;
    overflow: auto;
    background: #140f1b;
    color: #ffe5d1;
    border: 1px solid #ff786f;
    box-shadow:
        inset 0 0 0 3px #421f30,
        6px 6px #0b0415,
        0 0 70px #da263e33;
    font: var(--dream-size)/1.5 var(--serif);
    --accent: #ffad8f;
    --ink: #ffe5d1;
}
.signal.entered {
    width: min(830px, 94vw);
}
.signal::backdrop {
    background: repeating-linear-gradient(#120616b8 0 2px, #06030ed6 2px 4px);
    backdrop-filter: grayscale(0.9) blur(2px);
}
.signal::after {
    content: "";
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: repeating-linear-gradient(transparent 0 3px, #05011126 3px 4px);
}
header {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    background: #922b43;
    color: white;
    padding: 5px 10px;
}
header span:last-child {
    white-space: nowrap;
    color: #ffd8bb;
}
.warning {
    text-align: center;
    padding: 25px 18px;
    background: radial-gradient(ellipse at top, #4e182b, transparent 75%);
}
svg {
    width: 88px;
    color: #ff8b7a;
    animation: tracking 6s steps(1) infinite;
}
h2 {
    font-size: 24px;
    color: #ffb09b;
    letter-spacing: 2px;
    text-shadow:
        2px 0 #941137,
        -2px 0 #126875;
}
button {
    margin-top: 24px;
    padding: 7px 24px;
    color: #270919;
    background: #ffac95;
    box-shadow:
        inset 2px 2px #fff2d3,
        inset -3px -3px #913448;
}
button:hover:enabled {
    color: black;
    background: #ffe3bf;
}
button:focus-visible {
    outline: 1px dotted #490b22;
    outline-offset: -5px;
}
.confirm {
    display: flex;
    gap: 16px;
    justify-content: center;
    align-items: center;
}
@keyframes tracking {
    92% {
        transform: translateX(-3px) scaleY(0.15);
    }
    94% {
        transform: translateX(2px);
    }
    96% {
        transform: none;
    }
}
@media (prefers-reduced-motion: reduce) {
    svg {
        animation: none;
    }
}
</style>
