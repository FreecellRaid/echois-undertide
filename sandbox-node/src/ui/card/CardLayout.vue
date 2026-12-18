<script setup lang="ts">
import { computed, watch, onBeforeUnmount } from 'vue';
import labels from '../../resources/labels.json' with { type: 'json' };
import { usePanelView } from '../../composables/panel.ts';
import { useSettings } from './settings/useSettings.ts';
import ActorList from './roster/ActorList.vue';
import JournalPanel from './journal/JournalPanel.vue';
import TopBar from './TopBar.vue';
import ScopeSettings from './settings/ScopeSettings.vue';
import InfiltrationPanel from './InfiltrationPanel.vue';
import MoodCheck from './MoodCheck.vue';

const view = usePanelView();
const { name, message, host, canAct, retryNeeded, card } = view;
const settings = useSettings(view);
const { editing, sceneCard, focus } = settings;
const dreaming = computed(() => !editing.value && canAct.value && !!card.value?.infiltrationDue);
const theme = () => (document.documentElement.dataset.theme = host.theme);
theme();
const timer = window.setInterval(theme, 500);
onBeforeUnmount(() => clearInterval(timer));
watch(message, (text) => {
    if (text) host.toast(text);
});
</script>
<template>
    <main class="card-layout">
        <div id="layers" style="display: contents"></div>
        <TopBar :settings="settings" />
        <nav :aria-label="labels.actors">
            <ActorList :settings="settings" />
        </nav>
        <MoodCheck
            v-if="sceneCard"
            :key="`moods-${focus}`"
            :snapshot="sceneCard"
            :editing="editing"
            :dreaming="dreaming"
        />
        <p v-else class="empty">
            {{ focus ? labels.loading : editing ? labels.addHint : labels.waitingActor }}
        </p>
        <ScopeSettings v-if="editing" :settings="settings" />
        <InfiltrationPanel v-else-if="dreaming || (canAct && retryNeeded)" />
        <JournalPanel v-else :key="`journal-${name}`" />
    </main>
</template>
<style src="./card.css"></style>

<style scoped>
.card-layout {
    position: relative;
    height: 100dvh;
    min-height: 340px;
    display: grid;
    grid-template-columns: 92px minmax(0, 1fr) clamp(284px, 29vw, 380px);
    grid-template-rows: auto minmax(0, 1fr);
    --column-gap: clamp(12px, 2vw, 32px);
    column-gap: var(--column-gap);
}
nav,
aside {
    min-width: 0;
    display: flex;
    flex-direction: column;
}
nav {
    border-right: 1px solid var(--rule);
    text-align: center;
    align-items: center;
}
aside {
    border-left: 1px solid var(--rule);
    padding: clamp(14px, 1.7vw, 28px);
    text-align: left;
    gap: 14px;
    overflow: auto;
}
.empty {
    margin: auto;
    color: var(--muted);
}
@media (max-height: 540px) {
    aside {
        gap: 7px;
        padding: 10px 14px;
    }
}
/* 窄屏将手记移到心境下方，头像栏仍跨两行。 */
@media (max-width: 800px) {
    .card-layout {
        grid-template-columns: 72px minmax(0, 1fr) 250px;
        --column-gap: 10px;
    }
}
@media (max-width: 570px) {
    .card-layout {
        grid-template-columns: 72px minmax(0, 1fr);
        grid-template-rows: auto minmax(155px, 1fr) minmax(310px, 1.25fr);
        min-height: 555px;
    }
    nav {
        grid-row: 2/4;
    }
    aside {
        grid-column: 2;
    }
}
</style>
