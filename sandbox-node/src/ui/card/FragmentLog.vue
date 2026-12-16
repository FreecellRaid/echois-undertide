<script setup lang="ts">
import labels from '../../resources/labels.json' with { type: 'json' };

import { usePanelView } from '../../composables/panel.ts';
const { card, canAct, fragment, busy, recordFragment } = usePanelView();
</script>
<template>
    <section v-if="card" class="fragments">
        <h2>{{ labels.fragments }}</h2>
        <div class="scroll">
            <ul v-if="card.fragments.length">
                <li v-for="f in card.fragments" :key="f.index">
                    {{ f.description }}
                    <slot name="actions" :fragment="f" />
                </li>
            </ul>
            <p v-else>{{ labels.emptyFragments }}</p>
        </div>
        <div v-if="canAct" class="fragment-entry">
            <input
                :aria-label="labels.description"
                v-model="fragment"
                :placeholder="labels.details"
                @keydown.enter="!$event.isComposing && !busy && fragment.trim() && recordFragment()"
            />
            <button type="button" @click="recordFragment()" :disabled="busy || !fragment.trim()">
                {{ labels.recordFragment }}
            </button>
        </div>
    </section>
</template>

<style scoped>
.card-layout .fragments {
    grid-area: fragments;
}
.card-layout .fragment-entry {
    display: flex;
    align-items: center;
    gap: 6px;
}
.card-layout .fragment-entry input {
    flex: 1;
}
.card-layout .fragment-entry button {
    flex: none;
}
.card-layout ul {
    margin: 4px 0;
    padding-left: 20px;
}
</style>
