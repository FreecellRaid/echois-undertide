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
        <TopBar :settings="settings" :dreaming="dreaming" />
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
            {{ focus ? labels.loading : editing ? labels.addHint : labels.waitingPlayers }}
        </p>
        <ScopeSettings v-if="editing" :settings="settings" />
        <InfiltrationPanel v-else-if="dreaming || (canAct && retryNeeded)" />
        <JournalPanel v-else :key="`journal-${name}`" />
    </main>
</template>
<style src="./card.css"></style>
