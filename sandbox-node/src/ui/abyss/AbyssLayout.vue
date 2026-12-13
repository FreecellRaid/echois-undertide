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
import InfiltrationPanel from '../card/InfiltrationPanel.vue';
import FragmentLog from '../card/FragmentLog.vue';
const {
    gm,
    name,
    names,
    card,
    selectActor,
    busy,
    selected,
    message,
    canAct,
    toggleMood,
    roll,
    changeProgress,
    progress,
    event,
    updateFragment,
    removeFragment,
} = usePanelView();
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
                    :disabled="busy"
                    @click="n !== name && selectActor(n)"
                >
                    <span :style="{ borderRadius: shape(n) }">
                        <character :name="n" mode="default"></character>
                    </span>
                    {{ n }}
                </button>
            </div>
        </nav>
        <SeaStage :portraits="portraits" :speed="speed" :light="light" />
        <aside>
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
                        {{ canAct ? '点选鱼或气泡，最多三项。留空可硬撑。' : '正在查看角色心境' }}
                    </p>
                    <TransitionGroup name="drift">
                        <button
                            v-for="m in picks"
                            :key="m.别名"
                            class="pick"
                            @click="toggleMood(m.别名)"
                        >
                            <strong>{{ m.别名 }}</strong>
                            <Solar icon="close-circle" />
                            <br />
                            {{ m.原句 }}
                        </button>
                    </TransitionGroup>
                </div>
                <div v-if="canAct" class="checks">
                    <label v-if="picks.length">
                        骰数修正
                        <input type="number" v-model.number="modifier" />
                    </label>
                    <button
                        class="gold"
                        :disabled="busy || picks.some((m) => m.state !== 0)"
                        @click="
                            roll(picks.length ? modifier : 0);
                            modifier = 0;
                        "
                    >
                        <Solar icon="dice" />
                        {{ gm ? '代骰' : '检定' }} · {{ picks.length ? '投掷' : '硬撑' }}
                    </button>
                    <div class="drying">
                        <DryingActions :key="name">
                            <template #wind><Solar icon="wind" /></template>
                            <template #sun><Solar icon="sun" /></template>
                        </DryingActions>
                    </div>
                </div>
                <div class="links">
                    <Sheet title="渗透" icon="waterdrop">
                        <template #label>
                            <span :class="{ urgent: card.infiltrationDue || event }">
                                渗透　{{ event?.phase || card.wet.length + ' / 3' }}
                            </span>
                        </template>
                        <InfiltrationPanel />
                    </Sheet>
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
            <p role="status">{{ message }}</p>
        </aside>
    </main>
</template>
<style src="./abyss.css"></style>
