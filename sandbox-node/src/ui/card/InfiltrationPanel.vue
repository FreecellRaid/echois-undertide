<script setup lang="ts">
import { computed } from 'vue';
import labels from '../../resources/labels.json' with { type: 'json' };
import { usePanelView } from '../../composables/panel.ts';
import JournalHeader from './journal/JournalHeader.vue';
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
        <JournalHeader
            :title="labels.infiltration"
            :name="name"
            :wet-count="card?.wet.length"
            :dreaming="card?.infiltrationDue"
        />
        <button class="gold" v-if="retryNeeded" :disabled="busy" @click="retryDream()">
            {{ labels.supplement }}
        </button>
        <template v-else>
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
            <button class="gold" :disabled="!ready" @click="submitDream()">
                {{ labels.sink }}
            </button>
        </template>
    </aside>
</template>
<style scoped>
.dream {
    border-top: 3px solid var(--alert);
}
h2 {
    font-size: 18px;
    color: var(--alert);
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
    width: 100%;
    resize: none;
    padding: 10px;
    background: var(--paper);
    border: 1px solid var(--rule);
}
</style>
