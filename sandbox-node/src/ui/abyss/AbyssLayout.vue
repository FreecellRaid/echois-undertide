<script setup lang="ts">
import labels from '../../resources/labels.json' with { type: 'json' };

import { ref, watch, computed } from 'vue';
import { sceneLeft } from './config.ts';
import { useViewport } from './useViewport.ts';
import JournalPanel from './journal/JournalPanel.vue';
import { usePanelView } from '../../composables/panel.ts';
import { useSettings } from './settings/useSettings.ts';
import ActorList from './roster/ActorList.vue';
import Solar from './components/Solar.vue';
import SettingsPanel from './settings/SettingsPanel.vue';
import SeaStage from './scene/SeaStage.vue';
import TideMeter from './infiltration/TideMeter.vue';

const view = usePanelView();
const { host, name, card, busy, message, canAct, retryNeeded, retryDream } = view;
const viewport = useViewport(host);
watch(message, (text) => {
    if (text) host.toast(text);
});
const speed = ref(matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1),
    light = ref(1);
const settings = useSettings(view, { speed, light });
const { draft, editing, portraits, saving, toggle, sceneCard } = settings;
const dreaming = computed(
    () => !editing.value && Boolean(card.value?.infiltrationDue && canAct.value),
);
</script>
<template>
    <main id="book" :style="{ transform: 'translate(-50%,-50%) scale(' + viewport.scale + ')' }">
        <div id="layers" style="display: contents"></div>
        <nav class="rail" :aria-label="labels.actors">
            <div class="tools">
                <button :disabled="busy || saving" @click="toggle">
                    <Solar icon="settings" />
                    {{ editing ? labels.back : labels.settings }}
                </button>
            </div>
            <ActorList :settings="settings" />
        </nav>
        <SeaStage
            :height="Math.round(viewport.height)"
            :dreaming="dreaming"
            :settings="editing"
            :card="sceneCard"
            :portraits="portraits"
            :speed="draft?.speed ?? speed"
            :light="draft?.light ?? light"
        />
        <TideMeter v-if="sceneCard" :count="sceneCard.wet.length" />
        <SettingsPanel v-if="editing" :settings="settings" />
        <button
            v-if="!editing && card && canAct && retryNeeded"
            class="retry"
            :disabled="busy"
            @click="retryDream()"
        >
            {{ labels.retry }}
        </button>
        <JournalPanel v-if="!editing && !dreaming" :key="name" />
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
    --scene-left: v-bind("sceneLeft + 'px'");
    position: absolute;
    left: 50%;
    top: 50%;
    width: 1600px;
    height: v-bind("viewport.height + 'px'");
    grid-template-rows: minmax(0, 1fr);
    display: grid;
    grid-template-columns: 150px 1120px 330px;
    isolation: isolate;
    overflow: hidden;
}
.rail,
aside {
    z-index: 1;
    padding: 30px 0;
    display: flex;
    flex-direction: column;
    align-items: end;
    min-height: 0;
}

.rail {
    position: relative;
    z-index: 12;
    align-items: center;
}
.tools {
    display: grid;
    gap: 14px;
}
.tools {
    padding-bottom: 24px;
    color: #fff0c7;
    border-bottom: 1px solid #fff0c780;
}
.tools button {
    text-shadow: 0 1px 4px #102332;
    filter: drop-shadow(0 1px 2px #102332);
}
.tools button:hover:not(:disabled) {
    color: white;
}
aside {
    text-align: right;
    padding: 55px 42px 36px 0px;
    gap: 18px;
}
</style>
