<script setup lang="ts">
import labels from '../../resources/labels.json' with { type: 'json' };

import { computed } from 'vue';
import { usePanelView } from '../../composables/panel.ts';

const { card, busy, canAct, dry } = usePanelView();
const available = computed(() =>
    card.value?.moods.some((m) => m.region === 'pool' && [1, 2, 3].includes(m.state)),
);
</script>

<template>
    <button type="button" :disabled="busy || !canAct || !available" @click="dry()">
        <slot name="sun" />
        {{ labels.dryAll }}
    </button>
</template>
