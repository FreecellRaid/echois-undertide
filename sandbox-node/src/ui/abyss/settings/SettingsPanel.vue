<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };

import type { Settings } from '../../../composables/useSettings.ts';
import ActionBar from '../components/ActionBar.vue';
import PortraitSettings from './PortraitSettings.vue';
import JournalHeader from '../journal/JournalHeader.vue';
import ActorPicker from '../../shared/ActorPicker.vue';
import Solar from '../components/Solar.vue';
const props = defineProps<{ settings: Settings }>();
const {
    draft,
    admin,
    focus,
    row,
    isPC,
    allowed,
    roster,
    mode,
    setRule,
    save,
    defaults,
    reset,
    saving,
    dirty,
    error,
} = props.settings;
</script>
<template>
    <aside v-if="draft" class="settings" :aria-label="labels.settings">
        <JournalHeader :title="labels.settings" :name="focus" />
        <fieldset :disabled="saving">
            <PortraitSettings v-if="admin" :draft="draft" :focus="focus" :row="row" />
            <label>
                {{ labels.speed }}
                <input type="range" min="0" max="2" step=".1" v-model.number="draft.speed" />
                <output>{{ draft.speed.toFixed(1) }}</output>
            </label>
            <label>
                {{ labels.brightness }}
                <input type="range" min="0" max="2" step=".1" v-model.number="draft.light" />
                <output>{{ draft.light.toFixed(1) }}</output>
            </label>
            <div v-if="isPC">
                <ActorPicker
                    :label="labels.visibleActors"
                    :key="focus"
                    :disabled="saving"
                    :self="focus"
                    :overview="draft.overview.includes(focus)"
                    :options="roster"
                    :selected="allowed"
                    :pcs="draft.pcs"
                    :mode="mode"
                    @change="(names, kind) => setRule(kind, names)"
                />
            </div>
            <p v-if="!admin">{{ labels.localOnly }}</p>
        </fieldset>
        <p v-if="error" role="alert">{{ error }}</p>
        <button class="defaults" :disabled="saving" :title="labels.resetHint" @click="defaults">
            <Solar icon="refresh" />
            {{ labels.defaults }}
        </button>
        <ActionBar>
            <button
                class="secondary"
                :title="labels.discard"
                :aria-label="labels.discard"
                :disabled="saving || !dirty"
                @click="reset"
            >
                <Solar icon="undo-left" />
            </button>
            <button class="gold" :disabled="saving" @click="save">
                <Solar icon="settings" />
                {{ labels.saveSettings }}
            </button>
        </ActionBar>
    </aside>
</template>
<style scoped>
fieldset {
    font-size: 18px;
    width: 100%;
    min-width: 0;
    flex: 1;
    overflow: auto;
    border: 0;
    border-top: 1px solid var(--rule);
    margin: 0;
    padding: 0 4px 10px;
}
label {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 7px 0;
}
input[type='range'] {
    width: 116px;
    margin-left: auto;
}
output {
    min-width: 38px;
    font-size: 16px;
    font-variant-numeric: tabular-nums;
}
.defaults {
    font-size: 20px;
}
p {
    color: var(--muted);
    font-size: 16px;
    margin-top: 8px;
}
.gold {
    display: flex;
    justify-content: space-between;
    align-items: center;
    text-align: right;
    font-size: 20px;
}
[role='alert'] {
    color: var(--alert);
    overflow-wrap: anywhere;
    max-height: 80px;
    overflow: auto;
}
</style>
