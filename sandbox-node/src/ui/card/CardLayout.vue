<script setup lang="ts">
import { computed, watch, onBeforeUnmount } from 'vue';
import labels from '../../resources/labels.json' with { type: 'json' };
import { usePanelView } from '../../composables/panel.ts';
import { useSettings } from '../../composables/useSettings.ts';
import ActorList from '../shared/roster/ActorList.vue';
import JournalPanel from '../shared/journal/JournalPanel.vue';
import Solar from '../shared/Solar.vue';
import ScopeSettings from './ScopeSettings.vue';
import InfiltrationPanel from './InfiltrationPanel.vue';
import MoodCheck from './MoodCheck.vue';

const view = usePanelView();
const { gm, name, busy, message, host, canAct, retryNeeded, card } = view;
const settings = useSettings(view);
const { editing, sceneCard, focus, toggle, saving } = settings;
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
    <main class="card-layout" id="book">
        <div id="layers" style="display: contents"></div>
        <nav :aria-label="labels.actors">
            <button class="toggle" v-if="gm" :disabled="busy || saving" @click="toggle">
                <Solar icon="settings" />
                {{ editing ? labels.back : labels.settings }}
            </button>
            <h2 v-else>{{ labels.actors }}</h2>
            <ActorList :settings="settings" show-names />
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
        <JournalPanel v-else :key="`journal-${name}`" :help="labels.cardHelp" />
    </main>
</template>
<style src="./card.css"></style>
