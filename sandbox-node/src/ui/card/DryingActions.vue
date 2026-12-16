<script setup>
import { computed } from 'vue';
import { usePanelView } from '../../panelView.js';

const { card, busy, canAct, dry } = usePanelView();
const available = computed(() =>
    card.value?.moods.some((m) => m.region === 'pool' && [1, 2, 3].includes(m.state)),
);
</script>

<template>
    <button type="button" :disabled="busy || !canAct || !available" @click="dry()">
        <slot name="sun" />
        晾干
    </button>
</template>
