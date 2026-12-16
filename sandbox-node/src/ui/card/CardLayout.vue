<script setup lang="ts">
import labels from '../../resources/labels.json' with { type: 'json' };

import { usePanelView } from '../../composables/panel.ts';
import CharacterRoster from './CharacterRoster.vue';
import FragmentLog from './FragmentLog.vue';
import InfiltrationPanel from './InfiltrationPanel.vue';
import MoodCheck from './MoodCheck.vue';
import ProgressHeader from './ProgressHeader.vue';
const { message, card, names } = usePanelView();
</script>
<template>
    <main class="card-layout">
        <CharacterRoster />
        <ProgressHeader />
        <p role="status" v-if="message">{{ message }}</p>
        <template v-if="card">
            <MoodCheck />
            <InfiltrationPanel />
            <FragmentLog />
        </template>
        <p class="empty" v-else>{{ names.length ? labels.loading : labels.waitingPlayers }}</p>
    </main>
</template>
<style src="./card.css"></style>

<style scoped>
main {
    height: 100%;
    padding: clamp(8px, 1.6vw, 22px);
    display: grid;
    gap: 10px;
    grid-template-columns: clamp(62px, 8vw, 100px) minmax(0, 1.4fr) minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1.2fr) minmax(0, 1fr) auto;
    grid-template-areas: 'roster header header' 'roster check infiltration' 'roster check fragments' 'roster status status';
}
.empty {
    grid-area: check;
}
[role='status'] {
    grid-area: status;
    margin: 0;
    max-height: 3em;
    overflow: auto;
}
</style>
