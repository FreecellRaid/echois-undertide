<script setup lang="ts">
import labels from '../../resources/labels.json' with { type: 'json' };

import { usePanelView } from '../../composables/panel.ts';
const { gm, progress, busy, changeProgress } = usePanelView();
</script>
<template>
    <header>
        <div>
            <small>{{ labels.title }}</small>
            <h1>{{ gm ? labels.keeperJournal : labels.playerJournal }}</h1>
        </div>
        <div class="progress">
            <label v-for="key in ['dreamDepth', 'dreamPointer'] as const" :key="key">
                {{ key === 'dreamDepth' ? labels.dreamDepth : labels.dreamPointer }}
                <input
                    v-if="gm"
                    type="number"
                    min="0"
                    step="1"
                    :value="progress[key]"
                    :disabled="busy"
                    @change="changeProgress(key, ($event.target as HTMLInputElement).valueAsNumber)"
                />
                <strong v-else>{{ progress[key] ?? '—' }}</strong>
            </label>
        </div>
    </header>
</template>

<style scoped>
header {
    grid-area: header;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 2px solid var(--ink);
    gap: 8px;
    padding-bottom: 6px;
}
h1 {
    font-size: clamp(20px, 2.5vw, 32px);
}
.progress {
    display: flex;
    align-items: center;
    gap: 14px;
}
</style>
