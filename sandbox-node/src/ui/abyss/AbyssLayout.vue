<script setup lang="ts">
import labels from "../../resources/labels.json" with { type: "json" };

import { ref, watch, computed } from "vue";
import { sceneLeft } from "./config.ts";
import { useViewport } from "./useViewport.ts";
import JournalPanel from "./journal/JournalPanel.vue";
import DreamDial from "./components/DreamDial.vue";
import { usePanelView } from "../../composables/panel.ts";
import { useSettings } from "./settings/useSettings.ts";
import ActorList from "./roster/ActorList.vue";
import Solar from "./components/Solar.vue";
import SettingsPanel from "./settings/SettingsPanel.vue";
import SeaStage from "./scene/SeaStage.vue";
import TideMeter from "./infiltration/TideMeter.vue";

const view = usePanelView();
const { host, name, card, busy, message, canAct, retryNeeded, retryDream } = view;
const viewport = useViewport(host);
watch(message, (text) => {
    if (text) host.toast(text);
});
const speed = ref(matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1),
    light = ref(1);
const settings = useSettings(view, { speed, light });
const { draft, effective, editing, portraits, saving, dirty, toggle, sceneCard } = settings;
const dreaming = computed(
    () => !editing.value && Boolean(card.value?.infiltrationDue && canAct.value),
);
</script>
<template>
    <main id="book" :style="{ transform: 'translate(-50%,-50%) scale(' + viewport.scale + ')' }">
        <div id="layers" style="display: contents"></div>
        <nav class="rail" :aria-label="labels.actors">
            <ActorList :settings="settings" />
            <div class="tools">
                <button :disabled="busy || saving" @click="toggle">
                    <Solar icon="settings" />
                    {{ !editing ? labels.settings : dirty ? labels.saveAndBack : labels.back }}
                </button>
            </div>
        </nav>
        <SeaStage
            :height="Math.round(viewport.height)"
            :extension="Math.ceil(viewport.extraLeft / 4) * 4"
            :dreaming="dreaming"
            :settings="editing"
            :card="sceneCard"
            :portraits="portraits"
            :quality="effective"
            @slow="settings.reduceQuality"
            :speed="draft?.speed ?? speed"
            :light="draft?.light ?? light"
        />
        <TideMeter v-if="sceneCard && !dreaming" :count="sceneCard.wet.length" />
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
        <DreamDial />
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
    /* 设置和渗透共用底部行，避免字号和图标基线影响对齐。 */
    --footer-bottom: 46px;
    --footer-height: 32px;
    --scene-left: v-bind("sceneLeft + 'px'");
    position: absolute;
    left: 50%;
    top: 50%;
    --extra-left: v-bind("viewport.extraLeft + 'px'");
    width: calc(1600px + 2 * var(--extra-left));
    padding-inline: var(--extra-left);
    height: v-bind("viewport.height + 'px'");
    grid-template-rows: minmax(0, 1fr);
    display: grid;
    grid-template-columns: 150px 1120px 330px;
    isolation: isolate;
    overflow: hidden;
}
.rail,
aside {
    display: flex;
    flex-direction: column;
    min-height: 0;
}

.rail {
    position: relative;
    z-index: 12;
    /* 让头像之间和下方的空白区域透传给海面裂痕。 */
    pointer-events: none;
    right: v-bind("viewport.railShift + 'px'");
    /* 保留原设置区的 56px，头像起点不随按钮移位。 */
    padding: 86px 0 var(--footer-bottom);
    align-items: center;
}
.rail :deep(button),
.rail :deep(.face i) {
    pointer-events: auto;
}
.tools {
    display: grid;
    flex: none;
    margin-top: auto;
    padding-top: 24px;
    color: #fff0c7;
}
.tools button {
    display: flex;
    align-items: center;
    height: var(--footer-height);
    white-space: nowrap;
    text-shadow: 0 1px 4px #102332;
    filter: drop-shadow(0 1px 2px #102332);
}
.tools button:hover:not(:disabled) {
    color: white;
}
aside {
    z-index: 1;
    align-items: end;
    text-align: right;
    padding: 55px 42px 36px 0px;
    gap: 18px;
}
</style>
