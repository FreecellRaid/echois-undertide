<script setup>
import { 海水 } from './scene.config.js';
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { usePanelView } from '../../panelView.js';
import { usePortraits } from './portraits.js';
import { randomFor } from './geometry.js';
import Solar from './Solar.vue';
import Sheet from './Sheet.vue';
import ArtSettings from './ArtSettings.vue';
import SeaStage from './SeaStage.vue';
import ScopeSettings from '../card/ScopeSettings.vue';
import DryingActions from '../card/DryingActions.vue';
import TideMeter from './TideMeter.vue';
import FragmentLog from '../card/FragmentLog.vue';
const {
    gm,
    name,
    names,
    card,
    selectActor,
    needsInfiltration,
    busy,
    selected,
    message,
    canAct,
    toggleMood,
    action,
    actionLabel,
    actOnSelection,
    changeProgress,
    progress,
    event,
    updateFragment,
    removeFragment,
} = usePanelView();
watch(message, (text) => {
    if (text) window.EI.toast(text);
});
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
const dreaming = computed(() =>
    Boolean(
        card.value &&
        canAct.value &&
        (card.value.infiltrationDue || event.value?.name === card.value.name),
    ),
);
const portraits = usePortraits(window.EI, name, message);
const speed = ref(matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1),
    light = ref(1),
    modifier = ref(0),
    scale = ref(1),
    editing = ref(null);
const picks = computed(() =>
    selected.value.map((a) => card.value?.moods.find((m) => m.别名 === a)).filter(Boolean),
);
function fit() {
    scale.value = Math.min(innerWidth / 1600, innerHeight / 900);
}
fit();
const root = document.documentElement;
root.style.setProperty('--light-paper', 海水.纸色);
root.style.setProperty('--dark-paper', 海水.深色纸色);
// EI exposes a live theme getter without a change event.
function syncTheme() {
    const theme = window.EI.theme === 'dark' ? 'dark' : 'light';
    if (root.dataset.theme !== theme) root.dataset.theme = theme;
}
syncTheme();
const themeTimer = setInterval(syncTheme, 500);
onBeforeUnmount(() => clearInterval(themeTimer));
onMounted(() => window.addEventListener('resize', fit));
onBeforeUnmount(() => window.removeEventListener('resize', fit));
watch(name, () => {
    modifier.value = 0;
    editing.value = null;
});
function shape(n) {
    const r = randomFor(n);
    const four = () => Array.from({ length: 4 }, () => Math.round(36 + r() * 28) + '%').join(' ');
    return four() + ' / ' + four();
}
</script>
<template>
    <main id="book" :style="{ transform: 'translate(-50%,-50%) scale(' + scale + ')' }">
        <nav class="rail" aria-label="角色">
            <div v-if="gm" class="tools">
                <ScopeSettings>
                    <Solar icon="settings" />
                    设置
                </ScopeSettings>
                <ArtSettings :portraits="portraits" v-model:speed="speed" v-model:light="light" />
            </div>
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
        </nav>
        <SeaStage :dreaming="dreaming" :portraits="portraits" :speed="speed" :light="light" />
        <TideMeter v-if="card" :count="card.wet.length" />
        <aside v-if="!dreaming">
            <header>
                <small>{{ gm ? '守梦人手记' : '游离者手记' }}</small>
                <h1>{{ name || '潮汐之下' }}</h1>
            </header>
            <div class="gauges">
                <label v-for="key in ['梦境深度', '梦的指针']" :key="key">
                    <Solar :icon="key === '梦境深度' ? 'water' : 'compass'" />
                    {{ key }}
                    <input
                        v-if="gm"
                        type="number"
                        min="0"
                        :value="progress[key]"
                        :disabled="busy"
                        @change="changeProgress(key, $event.target.valueAsNumber)"
                    />
                    <b v-else>{{ progress[key] ?? '—' }}</b>
                </label>
            </div>
            <template v-if="card">
                <div class="journal">
                    <h2>
                        心境检定
                        <small>{{ selected.length }} / 3</small>
                    </h2>
                    <p v-if="!picks.length">
                        {{
                            canAct
                                ? '点选鱼或气泡，最多三项。首项潮湿时只风干首项，首项干燥时检定所有干燥心境。'
                                : '正在查看角色心境'
                        }}
                    </p>
                    <TransitionGroup name="drift">
                        <button
                            v-for="m in picks"
                            :key="m.别名"
                            class="pick"
                            @click="toggleMood(m.别名)"
                        >
                            <small v-if="m.state === 1">潮湿　</small>
                            <strong>{{ m.别名 }}</strong>
                            <Solar icon="close-circle" />
                            <br />
                            {{ m.原句 }}
                        </button>
                    </TransitionGroup>
                </div>
                <div v-if="canAct" class="checks">
                    <label v-if="action && !action.wind && picks.length">
                        骰数修正
                        <input type="number" v-model.number="modifier" />
                    </label>
                    <div class="drying">
                        <DryingActions :key="name">
                            <template #sun><Solar icon="sun" /></template>
                        </DryingActions>
                    </div>
                    <button
                        class="gold"
                        :disabled="busy || !action"
                        @click="
                            actOnSelection(modifier);
                            modifier = 0;
                        "
                    >
                        <Solar :icon="action?.wind ? 'wind' : 'dice'" />
                        {{ actionLabel }}
                        <template v-if="action?.aliases.length">
                            · {{ action.aliases.join('、') }}
                        </template>
                    </button>
                </div>
                <div class="links">
                    <Sheet title="怪诞碎片" icon="stars">
                        <template #label>怪诞碎片　{{ card.fragments.length }}</template>
                        <FragmentLog>
                            <template #actions="{ fragment: f }">
                                <span v-if="gm && f.source !== '玩家'" class="edit">
                                    <template v-if="editing?.id === f.id">
                                        <input v-model="editing.description" />
                                        <button
                                            :disabled="busy || !editing.description.trim()"
                                            @click="
                                                updateFragment(editing);
                                                editing = null;
                                            "
                                        >
                                            保存
                                        </button>
                                        <button @click="editing = null">取消</button>
                                        <button
                                            @click="
                                                removeFragment(f.id);
                                                editing = null;
                                            "
                                        >
                                            删除
                                        </button>
                                    </template>
                                    <button v-else @click="editing = { ...f }">
                                        <Solar icon="pen" />
                                        编辑
                                    </button>
                                </span>
                            </template>
                        </FragmentLog>
                    </Sheet>
                </div>
            </template>
            <p v-else>{{ names.length ? '正在读取角色…' : '等待角色加入' }}</p>
        </aside>
    </main>
</template>
<style src="./abyss.css"></style>

<style scoped>
#book {
    position: absolute;
    left: 50%;
    top: 50%;
    width: 1600px;
    height: 900px;
    display: grid;
    grid-template-columns: 150px 1120px 330px;
    isolation: isolate;
    overflow: hidden;
}
.rail,
aside {
    z-index: 1;
    padding: 50px 0;
    display: flex;
    flex-direction: column;
    align-items: end;
    min-height: 0;
}

.rail {
    align-items: center;
    padding-left: 22px;
}
.tools,
.faces {
    display: grid;
    gap: 14px;
}
.tools {
    padding-bottom: 24px;
    border-bottom: 1px solid var(--rule);
}
.faces {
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
aside {
    text-align: right;
    padding: 55px 42px 36px 12px;
    gap: 18px;
}
h1 {
    font-size: 44px;
    line-height: 1.25;
    letter-spacing: 0.09em;
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
}
.gauges,
.links {
    padding: 14px 0;
    border-block: 1px solid var(--rule);
    gap: 10px;
    width: 100%;
    display: flex;
    flex-direction: column;
}

.checks {
    width: 100%;
}
.gauges label,
.checks label {
    justify-content: flex-end;
    display: flex;
    align-items: center;
    gap: 6px;
}
.gauges input,
.gauges b,
.checks input {
    text-align: right;
}
.journal {
    flex: 1;
    min-height: 0;
    overflow: auto;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: end;
}
.journal p {
    font-size: 18px;
    margin-top: 15px;
    color: var(--muted);
    text-align: end;
}
.pick {
    display: block;
    text-align: right;
    margin: 14px 0;
    font-size: 17px;
    width: 100%;
    overflow-wrap: anywhere;
}
.pick strong {
    font-size: 21px;
}
.pick svg {
    margin: 0 0 0 8px;
}
.drift-enter-active {
    transition: 0.32s ease 0.28s;
}
.drift-leave-active {
    transition: 0.25s ease;
}
.drift-enter-from,
.drift-leave-to {
    opacity: 0;
    transform: translateX(-70px);
}
.checks {
    display: grid;
    gap: 14px;
}
.drying {
    display: flex;
    justify-content: flex-end;
}
.drying > :deep(button) {
    padding-right: 0;
}

.journal h2 {
    gap: 12px;
}
.links :deep(.action),
.checks .gold {
    text-align: right;
}
header {
    max-width: 100%;
}
h1,
header small,
.journal small {
    margin-right: -0.08em;
}
</style>
