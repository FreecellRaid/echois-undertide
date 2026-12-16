<script setup>
import { 海水 } from './scene.config.js';
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { usePanelView } from '../../panelView.js';
import { useSettings } from './settings/settings.js';
import ActorFaces from './ActorFaces.vue';
import Solar from './components/Solar.vue';
import ArtSettings from './portraits/ArtSettings.vue';
import SeaStage from './scene/SeaStage.vue';
import DryingActions from '../shared/DryingActions.vue';
import TideMeter from './infiltration/TideMeter.vue';
import JournalFragments from './JournalFragments.vue';
const view = usePanelView();
const {
    gm,
    name,
    names,
    card,
    busy,
    selected,
    message,
    canAct,
    toggleMood,
    clearSelection,
    action,
    actOnSelection,
    changeProgress,
    progress,
    retryNeeded,
    retryDream,
} = view;
watch(message, (text) => {
    if (text) window.EI.toast(text);
});

const speed = ref(matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1),
    light = ref(1),
    modifier = ref(0),
    scale = ref(1),
    showFragments = ref(false);
const settings = useSettings(view, speed, light);
const { draft, editing, focus, portraits, saving, toggle, sceneCard } = settings;
const dreaming = computed(
    () => !editing.value && Boolean(card.value?.infiltrationDue && canAct.value),
);
const picks = computed(() =>
    selected.value.map((a) => card.value?.moods.find((m) => m.别名 === a)).filter(Boolean),
);
watch(
    () => selected.value.length,
    (count, previous) => {
        if (count > previous) showFragments.value = false;
    },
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
    showFragments.value = false;
});
</script>
<template>
    <main id="book" :style="{ transform: 'translate(-50%,-50%) scale(' + scale + ')' }">
        <nav class="rail" aria-label="角色">
            <div class="tools">
                <button :disabled="busy || saving" @click="toggle">
                    <Solar icon="settings" />
                    {{ editing ? '返回' : '设置' }}
                </button>
            </div>
            <ActorFaces :settings="settings" />
        </nav>
        <SeaStage
            :dreaming="dreaming"
            :settings="editing"
            :card="sceneCard"
            :portraits="portraits"
            :speed="draft?.speed ?? speed"
            :light="draft?.light ?? light"
        />
        <TideMeter v-if="sceneCard" :count="sceneCard.wet.length" />
        <ArtSettings v-if="editing" :settings="settings">
            <header>
                <small>设置</small>
                <h1>{{ focus || '潮汐之下' }}</h1>
            </header>
        </ArtSettings>
        <button
            v-if="!editing && card && canAct && retryNeeded"
            class="retry"
            :disabled="busy"
            @click="retryDream()"
        >
            心境已沉底，点击补记碎片和指针
        </button>
        <aside v-if="!editing && !dreaming">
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
                <div class="switch" role="group" aria-label="手记内容">
                    <button :aria-pressed="showFragments" @click="showFragments = true">
                        怪诞
                        <small>{{ card.fragments.length }}</small>
                    </button>
                    <button :aria-pressed="!showFragments" @click="showFragments = false">
                        检定
                        <small>{{ selected.length }} / 3</small>
                    </button>
                </div>
                <JournalFragments v-show="showFragments" :key="name" />
                <div v-if="!showFragments" class="journal">
                    <p v-if="!picks.length">
                        {{
                            canAct
                                ? '点选鱼或气泡，最多三项。首项潮湿时只处理该项。未选心境时硬撑。'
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
                            <small v-if="m.state === 1 || m.state === 3">潮湿　</small>
                            <strong>{{ m.别名 }}</strong>
                            <Solar icon="close-circle" />
                            <br />
                            {{ m.原句 }}
                        </button>
                    </TransitionGroup>
                </div>
                <div v-if="canAct && !showFragments" class="checks">
                    <label v-if="action && !action.wind && picks.length">
                        骰数修正
                        <input type="number" v-model.number="modifier" />
                    </label>
                    <div class="drying">
                        <DryingActions :key="name" title="整池晾干" aria-label="整池晾干">
                            <template #sun>
                                <Solar icon="sun" />
                                整池
                            </template>
                        </DryingActions>
                    </div>
                    <div class="journal-actions">
                        <button
                            class="secondary"
                            title="清空选择"
                            aria-label="清空选择"
                            :disabled="busy || !selected.length"
                            @click="
                                clearSelection();
                                modifier = 0;
                            "
                        >
                            <Solar icon="eraser" />
                        </button>
                        <button
                            class="gold"
                            :disabled="busy || !action"
                            @click="
                                actOnSelection(modifier);
                                modifier = 0;
                            "
                        >
                            <Solar :icon="action?.wind ? 'wind' : 'dice'" />
                            {{ action?.wind ? '晾干' + action.aliases[0] : '潮汐池检定' }}
                        </button>
                    </div>
                </div>
            </template>
            <p v-else>{{ names.length ? '正在读取角色…' : '等待角色加入' }}</p>
        </aside>
    </main>
</template>
<style src="./abyss.css"></style>

<style scoped>
.retry {
    position: absolute;
    top: 24px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 10;
    background: var(--sheet);
    padding: 10px 20px;
    border: 1px solid var(--rule);
}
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
    position: relative;
    z-index: 12;
    align-items: center;
    padding-left: 22px;
}
.tools {
    display: grid;
    gap: 14px;
}
.tools {
    padding-bottom: 24px;
    border-bottom: 1px solid var(--rule);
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
.gauges {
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

.switch {
    width: 100%;
    display: flex;
    justify-content: space-between;
}
.switch button {
    padding: 0 0 6px;
    font-size: 24px;
    color: var(--muted);
    border-bottom: 2px solid transparent;
}
.switch button[aria-pressed='true'] {
    font-weight: bold;
    color: var(--ink);
    border-color: var(--accent);
}
.switch small {
    letter-spacing: 0.05em;
    margin-left: 4px;
    font-weight: normal;
}

.checks .gold {
    text-align: right;
    overflow-wrap: anywhere;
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
