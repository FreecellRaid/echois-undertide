<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };

import { qualities } from '../scene/waterMotion.ts';
import type { Settings } from './useSettings.ts';
import ActionBar from '../components/ActionBar.vue';
import PortraitSettings from './PortraitSettings.vue';
import JournalHeader from '../journal/JournalHeader.vue';
import ActorPicker from '../components/ActorPicker.vue';
import Solar from '../components/Solar.vue';
const props = defineProps<{ settings: Settings }>();
const {
    draft,
    effective,
    admin,
    focus,
    row,
    isPC,
    allowed,
    roster,
    automatic,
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
            <div class="quality" role="group" :aria-label="labels.quality">
                <span>{{ labels.quality }}</span>
                <button
                    v-for="level in qualities"
                    :key="level"
                    type="button"
                    :aria-pressed="draft.quality === level"
                    @click="draft.quality = effective = level"
                >
                    {{ labels[level] }}
                </button>
            </div>
            <p v-if="effective !== draft.quality">
                {{ labels.autoReduced }}{{ labels[effective] }}
            </p>
            <div v-if="isPC">
                <ActorPicker
                    :label="labels.visibleActors"
                    :key="focus"
                    :disabled="saving"
                    :self="focus"
                    :options="roster"
                    :selected="allowed"
                    :pcs="draft.pcs"
                    :automatic="automatic"
                    @change="setRule"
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
/* 立绘和本机设置的滑杆在同一列对齐。 */
fieldset :deep(label:not(.link)) {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 7px 0;
}
fieldset :deep(input[type='range']) {
    accent-color: #aa8132;
    width: 116px;
    margin-left: auto;
}
fieldset :deep(output) {
    min-width: 38px;
    font-size: 16px;
    font-variant-numeric: tabular-nums;
}
.quality {
    display: flex;
    align-items: center;
    margin: 10px 0;
}
.quality span {
    margin-right: auto;
}
.quality button {
    font-size: 16px;
    padding: 3px 10px;
    border: 1px solid var(--rule);
}
.quality button + button {
    border-left: 0;
}
.quality button[aria-pressed='true'] {
    background: var(--ink);
    color: var(--paper);
}
.defaults {
    font-size: 20px;
}
p,
fieldset :deep(> p) {
    color: var(--muted);
    font-size: 16px;
    margin-top: 8px;
}
[role='alert'] {
    color: var(--alert);
    overflow-wrap: anywhere;
    max-height: 80px;
    overflow: auto;
}
</style>
