<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };

import { computed } from 'vue';
import { usePanelView } from '../../../composables/panel.ts';
import { dreamConfig } from '../config.ts';
import { fishShape, fishPaint, crack } from '../scene/geometry.ts';
const props = defineProps({ offset: String });
const { card, busy, submitDream, retryNeeded, dreamDraft: draft } = usePanelView();
const chosen = computed(() => draft.value.chosen);
const line = computed(() =>
    busy.value ? dreamConfig.completion : dreamConfig.lines[chosen.value.length],
);
const fish = computed(() =>
    (card.value?.moods ?? [])
        .filter((m) => card.value?.wet.includes(m.alias))
        .map((m, i, all) => {
            const t = (2 * Math.PI * i) / all.length - 0.5;
            return {
                alias: m.alias,
                paint: fishPaint(m),
                ...fishShape(m.text || m.alias),
                x: Math.cos(t) * 414,
                y: Math.sin(t) * 273,
            };
        }),
);
const scar = computed(() => (draft.value.text.trim() ? crack(draft.value.text, 0) : ''));
const style = {
    '--size': dreamConfig.fontSize + 'px',
    '--split': dreamConfig.dispersion + 'px',
    '--blur': dreamConfig.blur + 'px',
    '--period': dreamConfig.period + 's',
};
function taken(alias: string) {
    return chosen.value.length >= 3 || chosen.value.includes(alias);
}
function pick(alias: string) {
    if (busy.value || retryNeeded.value || taken(alias)) return;
    chosen.value.push(alias);
}
async function submit() {
    if (busy.value || retryNeeded.value || chosen.value.length !== 3 || !draft.value.text.trim())
        return;
    await submitDream();
}
</script>
<template>
    <section class="dream" :style="style" :aria-label="labels.infiltration">
        <div class="grain"></div>
        <svg v-if="scar" class="scar" viewBox="-250 -200 500 400"><path :d="scar" /></svg>
        <div
            class="voice"
            :style="{ transform: offset, marginTop: dreamConfig.offsetY + 'px' }"
            aria-live="polite"
        >
            <p :key="line">{{ line }}</p>
        </div>
        <div class="school">
            <button
                v-for="f in fish"
                :key="f.alias"
                class="offering"
                :style="{ '--x': f.x + 'px', '--y': f.y + 'px', '--face': f.x > 0 ? -1 : 1 }"
                :aria-label="f.alias"
                :aria-hidden="taken(f.alias)"
                :disabled="busy || retryNeeded || taken(f.alias)"
                @click="pick(f.alias)"
            >
                <svg viewBox="0 0 146 80" :style="f.paint">
                    <path :d="f.tail" />
                    <path :d="f.body" />
                </svg>
                <span>{{ f.alias }}</span>
            </button>
        </div>
        <div class="response">
            <template v-if="chosen.length < 3">
                <p>{{ labels.chooseThree }}　{{ chosen.length }} / 3</p>
            </template>
            <template v-else>
                <textarea
                    v-model="draft.text"
                    :disabled="busy"
                    rows="2"
                    :aria-label="labels.fragments"
                    :placeholder="labels.writeFragment"
                    @keydown.enter.exact.prevent="!$event.isComposing && submit()"
                />
                <button :disabled="busy || retryNeeded || !draft.text.trim()" @click="submit">
                    {{ labels.sink }}
                </button>
            </template>
        </div>
    </section>
</template>
<style scoped>
.dream {
    position: absolute;
    inset: 0;
    color: #fff2db;
    pointer-events: none;
}
.grain {
    position: absolute;
    inset: 0 auto 0 calc(0px - var(--scene-left) - var(--extra-left));
    width: calc(1600px + var(--extra-left));
    background:
        repeating-linear-gradient(0deg, #160d240f 0 1px, transparent 1px 4px),
        radial-gradient(
            ellipse at calc(704px + var(--extra-left)) 49%,
            #75385366 0%,
            #09151dd9 64%,
            #0b1016 100%
        );
    mask-image: linear-gradient(90deg, transparent 3%, black 15%);
    animation: drown 1.3s both;
}
.scar {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    fill: #be395f;
    opacity: 0.32;
}
.voice {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    z-index: 5;
}
.voice p {
    letter-spacing: 0.22em;
    font-size: var(--size);
    font-weight: 600;
    animation:
        appear 0.62s ease-out both,
        split var(--period) ease-in-out infinite alternate;
    text-shadow:
        calc(-1 * var(--split)) 0 1px #ff2954,
        var(--split) 0 1px #16efff,
        0 2px 4px #711eef,
        0 0 7px #120513,
        0 0 18px #000;
}
@keyframes split {
    67% {
        text-shadow:
            var(--split) 1px 0 #ff325d,
            calc(-1 * var(--split)) -1px 1px #21e3ff,
            0 2px 4px #871cee,
            0 0 5px #000,
            0 0 18px #000;
    }
}
@keyframes appear {
    from {
        opacity: 0;
        filter: blur(var(--blur));
        letter-spacing: 0.42em;
    }
}
@keyframes drown {
    from {
        opacity: 0;
    }
}
.offering {
    z-index: 4;
    position: absolute;
    left: 50%;
    top: 50%;
    width: 170px;
    height: 94px;
    margin: -47px -85px;
    transform: translate(var(--x), var(--y));
    pointer-events: auto;
    transition:
        transform 0.6s,
        opacity 0.6s;
    color: #ffdaba;
}
.offering svg {
    width: 100%;
    stroke-width: 2;
    filter: drop-shadow(0 1px 3px #03151b66);
    animation: float 4s ease-in-out infinite alternate;
}
.offering:hover:not(:disabled) svg {
    stroke-width: 3;
}
.offering span {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    font-size: 23px;
    letter-spacing: 0.16em;
    text-shadow: 0 0 5px #000;
}
.offering[aria-hidden='true'] {
    transform: scale(0.25);
    opacity: 0;
    pointer-events: none;
}
@keyframes float {
    from {
        transform: scaleX(var(--face)) translateY(-4px);
    }
    to {
        transform: scaleX(var(--face)) translateY(5px);
    }
}
.response {
    position: absolute;
    z-index: 6;
    bottom: 83px;
    left: 50%;
    width: 570px;
    transform: translateX(-50%);
    text-align: center;
    pointer-events: auto;
    letter-spacing: 0.25em;
    animation: drown 0.45s;
}
.response p {
    font-size: 17px;
    line-height: 1.7;
}
.response textarea {
    display: block;
    background: transparent;
    border: 0;
    border-bottom: 1px solid #e6b09588;
    font: inherit;
    text-align: center;
    width: 100%;
    resize: none;
    color: inherit;
    letter-spacing: 0.12em;
}
textarea::placeholder {
    color: #c8bbbb;
}
.response button {
    margin: 14px auto 0;
    color: #ffc8b5;
    letter-spacing: 0.45em;
}
</style>
