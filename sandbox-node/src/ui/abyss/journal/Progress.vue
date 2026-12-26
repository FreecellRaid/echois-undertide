<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };

import { usePanelView } from '../../../composables/panel.ts';
import NumberInput from '../../shared/NumberInput.vue';
import Solar from '../components/Solar.vue';
const { gm, progress, busy, changeProgress } = usePanelView();
</script>
<template>
    <div class="gauge">
        <label :for="gm ? 'dreamPointer' : undefined">
            <Solar icon="compass" />
            {{ labels.dreamPointer }}
        </label>
        <NumberInput
            v-if="gm"
            id="dreamPointer"
            :min="0"
            :model-value="progress.dreamPointer"
            :disabled="busy"
            @update:model-value="changeProgress('dreamPointer', $event)"
        />
        <b v-else>{{ progress.dreamPointer ?? '—' }}</b>
    </div>
</template>
<style scoped>
.gauge {
    padding: 14px 0;
    border-block: 1px solid var(--rule);
    width: 100%;
    justify-content: flex-end;
    display: flex;
    align-items: center;
    gap: 6px;
}
.gauge b {
    text-align: right;
}
</style>
