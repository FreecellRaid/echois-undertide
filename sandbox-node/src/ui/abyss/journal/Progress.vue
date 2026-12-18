<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };

import { usePanelView } from '../../../composables/panel.ts';
import NumberInput from '../../shared/NumberInput.vue';
import Solar from '../components/Solar.vue';
const { gm, progress, busy, changeProgress } = usePanelView();
</script>
<template>
    <div class="gauges">
        <div class="gauge" v-for="key in ['dreamDepth', 'dreamPointer'] as const" :key="key">
            <label :for="gm ? key : undefined">
                <Solar :icon="key === 'dreamDepth' ? 'water' : 'compass'" />
                {{ labels[key] }}
            </label>
            <NumberInput
                v-if="gm"
                :id="key"
                :min="0"
                :model-value="progress[key]"
                :disabled="busy"
                @update:model-value="changeProgress(key, $event)"
            />
            <b v-else>{{ progress[key] ?? '—' }}</b>
        </div>
    </div>
</template>
<style scoped>
.gauges {
    padding: 14px 0;
    border-block: 1px solid var(--rule);
    gap: 10px;
    width: 100%;
    display: flex;
    flex-direction: column;
}

.gauge {
    justify-content: flex-end;
    display: flex;
    align-items: center;
    gap: 6px;
}
.gauges b {
    text-align: right;
}
</style>
