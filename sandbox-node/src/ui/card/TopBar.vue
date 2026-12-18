<script setup lang="ts">
import type { Settings } from './settings/useSettings.ts';
import labels from '../../resources/labels.json' with { type: 'json' };

import { usePanelView } from '../../composables/panel.ts';
import NumberInput from '../shared/NumberInput.vue';
import Solar from './components/Solar.vue';
const props = defineProps<{ settings: Settings }>();
const { editing, saving, toggle } = props.settings;
const { gm, progress, busy, changeProgress } = usePanelView();
</script>
<template>
    <header class="topbar">
        <button class="toggle" v-if="gm" :disabled="busy || saving" @click="toggle">
            <Solar icon="settings" />
            {{ editing ? labels.back : labels.settings }}
        </button>
        <h1 v-else>{{ labels.title }}</h1>
        <div class="gauges">
            <div class="gauge" v-for="key in ['dreamPointer', 'dreamDepth'] as const" :key="key">
                <label :for="gm ? key : undefined">
                    <Solar :icon="key === 'dreamDepth' ? 'water' : 'compass'" />
                    {{ labels[key] }}
                </label>
                <NumberInput
                    v-if="gm"
                    :id="key"
                    :min="0"
                    :model-value="progress[key]"
                    :disabled="busy || saving"
                    @update:model-value="changeProgress(key, $event)"
                />
                <b v-else>{{ progress[key] ?? '—' }}</b>
            </div>
        </div>
    </header>
</template>
<style scoped>
.topbar {
    grid-column: 1/-1;
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    padding: 8px 16px 8px 0;
    border-bottom: 1px solid var(--ink);
    font-size: 14px;
    white-space: nowrap;
}
.toggle,
h1 {
    justify-self: start;
    width: 92px;
    text-align: center;
}
h1 {
    font-size: 17px;
}
.gauges,
.gauge,
.toggle {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
}
.topbar .solar {
    margin: 0;
}
.gauges {
    justify-self: end;
    gap: 18px;
}
.gauge label {
    display: flex;
    align-items: center;
    gap: 6px;
}
.gauges b {
    color: var(--accent);
}
@media (max-width: 960px) {
    .topbar {
        font-size: 13px;
        padding: 6px 8px 6px 0;
    }
    .gauges {
        gap: 10px;
    }
    .gauges .solar {
        display: none;
    }
    .gauges .number-input {
        width: 5.2em;
    }
    .toggle,
    h1 {
        width: 72px;
    }
}
@media (max-width: 740px) {
    .gauges {
        flex-direction: column;
        gap: 2px;
        align-items: flex-end;
    }
}
@media (max-width: 430px) {
    .topbar {
        font-size: 12px;
    }
    .toggle,
    h1 {
        width: auto;
        padding-left: 4px;
        font-size: 14px;
    }
    .gauge {
        gap: 3px;
    }
}
</style>
