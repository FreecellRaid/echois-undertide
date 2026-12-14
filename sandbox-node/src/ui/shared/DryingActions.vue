<script setup>
import { computed } from 'vue';
import { usePanelView } from '../../panelView.js';

const { card, busy, canAct, dry } = usePanelView();
const available = computed(() =>
    card.value?.moods.some((m) => m.区域 === 'pool' && (m.state === 1 || m.state === 2)),
);
</script>

<template>
    <button type="button" :disabled="busy || !canAct || !available" @click="dry()">
        <slot name="sun" />
        晾干
    </button>
</template>
