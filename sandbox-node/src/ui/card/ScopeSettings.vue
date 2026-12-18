<script setup lang="ts">
import labels from '../../resources/labels.json' with { type: 'json' };
import type { Settings } from '../../composables/useSettings.ts';
import ActorPicker from '../shared/ActorPicker.vue';
import JournalHeader from '../shared/journal/JournalHeader.vue';
import Solar from '../shared/Solar.vue';
import ActionBar from '../shared/ActionBar.vue';
const props = defineProps<{ settings: Settings }>();
const {
    draft,
    focus,
    isPC,
    automatic,
    roster,
    allowed,
    setRule,
    saving,
    dirty,
    reset,
    save,
    error,
} = props.settings;
</script>
<template>
    <aside v-if="draft" class="settings">
        <JournalHeader :title="labels.settings" :name="focus" />
        <div class="fields">
            <label>
                {{ labels.cardSelect }}
                <select v-model="draft.actor" :disabled="saving || !draft.pcs.length">
                    <option v-if="!isPC" disabled :value="focus">
                        {{ focus || labels.waitingPlayers }}
                    </option>
                    <option v-for="pc in draft.pcs" :key="pc" :value="pc">{{ pc }}</option>
                </select>
            </label>
            <ActorPicker
                v-if="isPC"
                :key="focus"
                :self="focus"
                allow-remove-self
                :label="labels.visibleActors"
                :disabled="saving"
                :automatic="automatic"
                :options="roster"
                :selected="allowed"
                :pcs="draft.pcs"
                @change="setRule"
            />
            <p>{{ !roster.length ? labels.addHint : isPC ? labels.scopeHelp : labels.npcHelp }}</p>
            <p v-if="error" role="alert">{{ error }}</p>
        </div>
        <ActionBar>
            <button
                class="secondary"
                :disabled="saving || !dirty"
                :title="labels.discard"
                :aria-label="labels.discard"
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
.fields {
    width: 100%;
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 12px 3px;
    border-top: 1px solid var(--rule);
}
label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-weight: bold;
    gap: 8px;
}
select {
    min-width: 0;
    max-width: 55%;
    text-align: right;
}
p {
    font-size: 14px;
    color: var(--muted);
    text-align: left;
    margin-top: 22px;
}
[role='alert'] {
    color: var(--alert);
}
</style>
