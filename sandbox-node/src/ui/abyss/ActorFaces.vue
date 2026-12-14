<script setup>
import { ref, watch } from 'vue';
import { usePanelView } from '../../panelView.js';
import { randomFor } from './scene/geometry.js';
const { name, names, card, event, busy, selectActor, needsInfiltration } = usePanelView();
const flagged = ref(new Set());
function infiltrating(n) {
    return (
        event.value?.name === n ||
        (card.value?.name === n ? card.value.infiltrationDue : flagged.value.has(n))
    );
}
// Keep EI subscriptions for the focused card. Only sample other visible characters.
watch(
    [() => JSON.stringify(names.value), name],
    (_, __, cleanup) => {
        let stopped = false,
            timer;
        async function scan() {
            const next = new Set();
            for (const n of names.value) {
                if (stopped || window.EI.visible === false) break;
                if (n === name.value) continue;
                try {
                    if (await needsInfiltration(n)) next.add(n);
                } catch {
                    /* A removed or unreadable card should not block the roster. */
                }
            }
            if (stopped) return;
            if (window.EI.visible !== false) flagged.value = next;
            timer = setTimeout(scan, 6000);
        }
        const off = window.EI.onVisible((show) => {
            if (show && timer) {
                clearTimeout(timer);
                timer = null;
                scan();
            }
        });
        cleanup(() => {
            stopped = true;
            clearTimeout(timer);
            off?.();
        });
        scan();
    },
    { immediate: true },
);
function shape(n) {
    const r = randomFor(n);
    const four = () => Array.from({ length: 4 }, () => Math.round(36 + r() * 28) + '%').join(' ');
    return four() + ' / ' + four();
}
</script>
<template>
    <div class="faces">
        <button
            v-for="n in names"
            :key="n"
            :aria-pressed="name === n"
            :class="{ infiltrating: infiltrating(n) }"
            :aria-label="n + (infiltrating(n) ? ' · 渗透' : '')"
            :title="n + (infiltrating(n) ? ' · 渗透' : '')"
            :disabled="busy"
            @click="n !== name && selectActor(n)"
        >
            <span :style="{ borderRadius: shape(n) }">
                <character :name="n" mode="default"></character>
            </span>
        </button>
    </div>
</template>
<style scoped>
.faces {
    display: grid;
    overflow: auto;
    padding: 22px 9px;
    gap: 22px;
}
.faces button {
    width: 96px;
    overflow-wrap: anywhere;
    font-weight: 600;
}
.faces span,
character {
    display: grid;
    place-items: center;
    width: 76px;
    height: 84px;
    background: #ccd3c5;
    color: #242b28;
    overflow: hidden;
}
.faces span {
    margin: 6px auto 9px;
    outline: 1px solid var(--rule);
    outline-offset: 3px;
    transition: transform 0.35s;
}
.faces character {
    transition: filter 0.6s;
}
.faces .infiltrating character {
    filter: invert(1);
}
.faces .infiltrating span {
    box-shadow:
        -3px 0 7px #ff315c88,
        3px 0 7px #00eaff88;
}
.faces button:hover span {
    transform: rotate(4deg) translateY(-3px);
}
.faces [aria-pressed='true'] span {
    outline: 4px solid var(--gold);
}
character:empty::before {
    content: attr(name);
    font-size: 38px;
    width: 1em;
    overflow: hidden;
    white-space: nowrap;
}
</style>
