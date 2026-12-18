<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };

import { usePanelView } from '../../../composables/panel.ts';
import Solar from '../components/Solar.vue';
const { gm, progress, busy, changeProgress } = usePanelView();
</script>
<template>
    <div class="gauges">
        <label v-for="key in ['dreamDepth', 'dreamPointer'] as const" :key="key">
            <Solar :icon="key === 'dreamDepth' ? 'water' : 'compass'" />
            {{ key === 'dreamDepth' ? labels.dreamDepth : labels.dreamPointer }}
            <input
                v-if="gm"
                type="number"
                min="0"
                :value="progress[key]"
                :disabled="busy"
                @change="changeProgress(key, ($event.target as HTMLInputElement).valueAsNumber)"
            />
            <b v-else>{{ progress[key] ?? '—' }}</b>
        </label>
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

.gauges label {
    justify-content: flex-end;
    display: flex;
    align-items: center;
    gap: 6px;
}
.gauges input,
.gauges b {
    text-align: right;
}
</style>
