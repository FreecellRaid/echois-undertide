<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };
import messages from '../../../resources/messages.json' with { type: 'json' };

import { usePanelView } from '../../../composables/panel.ts';
import { ref, watch } from 'vue';
import JournalHeader from './JournalHeader.vue';
import Progress from './Progress.vue';
import Check from './Check.vue';
import Fragments from './Fragments.vue';
const { name, names, gm, card, selected } = usePanelView();
const showFragments = ref(false);
watch(
    () => selected.value.length,
    (count, previous) => {
        if (count > previous) showFragments.value = false;
    },
);
</script>
<template>
    <aside>
        <JournalHeader :title="gm ? labels.keeperJournal : labels.playerJournal" :name="name" />
        <Progress />
        <template v-if="card">
            <div class="switch" role="group" :aria-label="labels.journalContent">
                <button :aria-pressed="showFragments" @click="showFragments = true">
                    {{ labels.journalFragments }}
                    <small>{{ card.fragments.length }}</small>
                </button>
                <button :aria-pressed="!showFragments" @click="showFragments = false">
                    {{ messages.check }}
                    <small>{{ selected.length }} / 3</small>
                </button>
            </div>
            <Fragments v-show="showFragments" />
            <Check v-if="!showFragments" />
        </template>
        <p v-else>{{ names.length ? labels.loading : labels.waitingActor }}</p>
    </aside>
</template>
<style scoped>
.switch {
    width: 100%;
    display: flex;
    justify-content: end;
    gap: 32px;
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
</style>
