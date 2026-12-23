<script setup lang="ts">
import { computed, watch, onBeforeUnmount } from 'vue';
import labels from '../../resources/labels.json' with { type: 'json' };
import { usePanelView } from '../../composables/panel.ts';
import { useSettings } from './settings/useSettings.ts';
import ActorList from './roster/ActorList.vue';
import JournalSplit from './JournalSplit.vue';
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
        <JournalSplit>
            <template #moods>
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
            </template>
            <ScopeSettings v-if="editing" :settings="settings" />
            <InfiltrationPanel v-else-if="dreaming || (canAct && retryNeeded)" />
            <JournalPanel v-else :key="`journal-${name}`" />
        </JournalSplit>
    </main>
</template>
<style src="./card.css"></style>

<style scoped>
.card-layout {
    position: relative;
    height: 100dvh;
    min-height: 340px;
    display: grid;
    grid-template-columns: 92px minmax(0, 1fr);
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
    padding: clamp(14px, 1.7vw, 28px) clamp(12px, 1.5vw, 20px);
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
@media (max-width: 800px) {
    .card-layout {
        grid-template-columns: 72px minmax(0, 1fr);
        --column-gap: 10px;
    }
}
@media (max-width: 570px) {
    .card-layout {
        grid-template-columns: minmax(0, 1fr);
        grid-template-rows: auto auto minmax(426px, 1fr);
        min-height: 555px;
    }
    nav {
        border-right: 0;
        border-bottom: 1px solid var(--rule);
    }
    aside {
        gap: 7px;
        padding: 6px 12px 10px;
    }
}
</style>
