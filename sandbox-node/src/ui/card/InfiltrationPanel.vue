<script setup lang="ts">
import { computed } from 'vue';
import labels from '../../resources/labels.json' with { type: 'json' };
import { usePanelView } from '../../composables/panel.ts';
import JournalHeader from './journal/JournalHeader.vue';
import ActionBar from './components/ActionBar.vue';
import Solar from './components/Solar.vue';
const {
    name,
    card,
    busy,
    dreamDraft: draft,
    submitDream,
    retryNeeded,
    retryDream,
} = usePanelView();
const ready = computed(
    () => draft.value.chosen.length === 3 && !!draft.value.text.trim() && !busy.value,
);
</script>
<template>
    <aside class="dream">
        <JournalHeader dreaming :name="name" :wet-count="card?.wet.length" />
        <template v-if="!retryNeeded">
            <h2>{{ labels.chooseThree }} · {{ draft.chosen.length }} / 3</h2>
            <div class="chosen">
                <button
                    v-for="(alias, index) in draft.chosen"
                    :key="alias"
                    :disabled="busy"
                    @click="draft.chosen.splice(index, 1)"
                >
                    {{ alias }}
                    <Solar icon="close-circle" />
                </button>
            </div>
            <textarea
                v-if="draft.chosen.length === 3"
                v-model="draft.text"
                :aria-label="labels.fragments"
                :placeholder="labels.writeFragment"
                rows="3"
                :disabled="busy"
                @keydown.enter.exact.prevent="!$event.isComposing && ready && submitDream()"
            />
        </template>
        <ActionBar>
            <button v-if="retryNeeded" class="gold" :disabled="busy" @click="retryDream()">
                <Solar icon="refresh" />
                {{ labels.retry }}
            </button>
            <template v-else>
                <button class="gold" :disabled="!ready" @click="submitDream()">
                    <Solar icon="water" />
                    {{ labels.sink }}
                </button>
                <button
                    class="secondary"
                    type="button"
                    :title="labels.clearSelection"
                    :aria-label="labels.clearSelection"
                    :disabled="busy || !draft.chosen.length"
                    @click="draft.chosen = []"
                >
                    <Solar icon="undo-left" />
                </button>
            </template>
        </ActionBar>
    </aside>
</template>
<style scoped>
.dream {
    background: var(--paper);
    color: var(--ink);
}
.journal-actions {
    margin-top: auto;
    flex: none;
}
.secondary:hover:enabled {
    background: var(--ink);
    color: var(--paper);
}
h2 {
    font-size: 18px;
}
.chosen {
    width: 100%;
    flex: 1;
    min-height: 0;
    overflow: auto;
}
.chosen button {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
    border-bottom: 1px solid var(--rule);
    padding: 10px 0;
    overflow-wrap: anywhere;
}
textarea {
    padding: 7px 9px;
    border: 1px solid var(--rule);
    border-radius: 2px;
    background: var(--sheet);
    width: 100%;
    resize: none;
}
textarea::placeholder {
    color: var(--muted);
}
</style>
