<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };
import messages from '../../../resources/messages.json' with { type: 'json' };

import { usePanelView } from '../../../composables/panel.ts';
import { ref, watch } from 'vue';
import PanelTabs from '../components/PanelTabs.vue';
import JournalHeader from './JournalHeader.vue';
import Progress from './Progress.vue';
import Check from './Check.vue';
import Fragments from './Fragments.vue';
const { name, names, gm, card, selected, action } = usePanelView();
const active = ref('check');
watch(
    () => selected.value.length,
    (count, previous) => {
        if (count > previous) active.value = 'check';
    },
);
</script>
<template>
    <aside>
        <JournalHeader :title="gm ? labels.keeperJournal : labels.playerJournal" :name="name" />
        <Progress />
        <PanelTabs
            v-if="card"
            v-model="active"
            :label="labels.journalContent"
            :tabs="[
                {
                    value: 'fragments',
                    label: labels.journalFragments,
                    count: card.fragments.length,
                },
                {
                    value: 'check',
                    label: messages.check,
                    count: action?.wind ? '1 / 1' : selected.length + ' / 3',
                },
            ]"
        >
            <template #fragments><Fragments /></template>
            <template #check><Check v-if="active === 'check'" /></template>
        </PanelTabs>
        <p v-else>{{ names.length ? labels.loading : labels.waitingActor }}</p>
    </aside>
</template>
