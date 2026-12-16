<script setup>
import ActorPicker from './settings/ActorPicker.vue';
import { ref, watch } from 'vue';
import { usePanelView } from '../../panelView.js';
import { randomFor } from './scene/geometry.js';
const { name, names, card, busy, selectActor, needsInfiltration } = usePanelView();
const props = defineProps({ settings: Object });
const { admin, roster, draft, focus, changedNames, setRoster, saving } = props.settings;
const adding = ref(false);
const popTop = ref(0);
function toggleAdd(event) {
    const el = event.currentTarget;
    popTop.value = Math.max(20, Math.min(390, el.offsetTop - 85));
    adding.value = !adding.value;
}
watch(admin, () => (adding.value = false));
function select(n) {
    if (admin.value) draft.value.actor = n;
    else if (n !== name.value) selectActor(n);
}
const flagged = ref(new Set());
function infiltrating(n) {
    return card.value?.name === n ? card.value.infiltrationDue : flagged.value.has(n);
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
        <div class="face" v-for="n in roster" :key="n">
            <button
                :aria-pressed="focus === n"
                :class="{ infiltrating: infiltrating(n) }"
                :aria-label="n + (infiltrating(n) ? ' · 渗透' : '')"
                :title="n + (infiltrating(n) ? ' · 渗透' : '')"
                :disabled="busy || saving"
                @click="select(n)"
            >
                <span :style="{ borderRadius: shape(n) }">
                    <character :name="n" mode="default"></character>
                </span>
            </button>
            <button
                v-if="admin"
                class="remove"
                :aria-label="'从头像栏移除' + n"
                :disabled="saving"
                @click="setRoster(roster.filter((x) => x !== n))"
            >
                ×
            </button>
            <i v-if="changedNames.includes(n)" title="未保存"></i>
        </div>
        <div
            v-if="admin"
            class="add"
            @keydown.esc="adding = false"
            @focusout="!$event.currentTarget.contains($event.relatedTarget) && (adding = false)"
        >
            <button
                class="plus"
                aria-label="添加角色"
                :aria-expanded="adding"
                :disabled="saving"
                @click="toggleAdd"
            >
                <span :style="{ borderRadius: shape('添加角色') }">＋</span>
            </button>
            <fieldset
                v-if="adding"
                class="popover"
                :style="{ top: popTop + 'px' }"
                :disabled="saving"
            >
                <header>
                    房间角色
                    <button aria-label="关闭" @click="adding = false">×</button>
                </header>
                <ActorPicker
                    embedded
                    label="房间角色"
                    :options="draft.available"
                    :pcs="draft.pcs"
                    :selected="roster"
                    :mode="draft.config.room === null ? 'pc' : 'custom'"
                    @change="(names, mode) => setRoster(names, mode === 'pc')"
                />
                <button class="done" @click="adding = false">完成</button>
            </fieldset>
        </div>
    </div>
</template>
<style scoped>
.faces {
    display: grid;
    overflow: auto;
    padding: 22px 9px;
    gap: 22px;
}
.face > button:first-child {
    width: 96px;
    overflow-wrap: anywhere;
    font-weight: 600;
}
.faces .face > button > span,
.faces .plus span,
character {
    display: grid;
    place-items: center;
    width: 76px;
    height: 84px;
    background: #ccd3c5;
    color: #242b28;
    overflow: hidden;
}
.faces .face > button > span,
.faces .plus span {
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
.faces .face button:hover span,
.faces .plus:hover span {
    transform: rotate(4deg) translateY(-3px);
}
.faces .face [aria-pressed='true'] span {
    outline: 4px solid var(--gold);
}
character:empty::before {
    content: attr(name);
    font-size: 38px;
    width: 1em;
    overflow: hidden;
    white-space: nowrap;
}

.face {
    position: relative;
}
.add {
    position: static;
}
.remove,
.face i {
    position: absolute;
    border-radius: 50%;
    background: var(--sheet);
}
.remove {
    right: 0;
    top: 0;
    width: 27px;
    height: 27px;
    line-height: 23px;
    border: 1px solid var(--rule);
}
.face i {
    background: var(--gold);
    width: 12px;
    height: 12px;
    left: 6px;
    top: 6px;
    box-shadow: 0 0 0 2px var(--paper);
}
.plus {
    width: 96px;
}
.faces .plus span {
    outline-style: dashed;
    background: color-mix(in srgb, var(--rule) 12%, transparent);
    color: inherit;
    font-size: 36px;
}
.popover {
    position: absolute;
    left: 145px;
    max-height: 480px;
    width: 310px;

    overflow: auto;
    background: var(--sheet);
    border: 1px solid var(--rule);
    box-shadow: 0 14px 40px #0003;
    padding: 18px;
    margin: 0;
    text-align: right;
}
header {
    display: flex;
    justify-content: space-between;
    font-weight: bold;
    margin-bottom: 10px;
}
.done {
    margin-top: 12px;
    font-size: 18px;
    color: var(--accent);
}
</style>
