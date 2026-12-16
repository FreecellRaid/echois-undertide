<script setup lang="ts">
import labels from '../../resources/labels.json' with { type: 'json' };

import { usePanelView } from '../../composables/panel.ts';
const { card, canAct, busy, dreamDraft, submitDream, retryNeeded, retryDream } = usePanelView();
</script>
<template>
    <section v-if="card" class="infiltration">
        <h2>{{ labels.infiltration }}</h2>
        <div class="scroll">
            <p>{{ labels.wetCount }}{{ card.wet.length }} / 3</p>
            <button v-if="retryNeeded && canAct" :disabled="busy" @click="retryDream()">
                {{ labels.supplement }}
            </button>
            <template v-else-if="card.infiltrationDue && canAct">
                <fieldset>
                    <legend>{{ labels.chooseWet }}</legend>
                    <label v-for="a in card.wet" :key="a">
                        <input
                            type="checkbox"
                            :value="a"
                            v-model="dreamDraft.chosen"
                            :disabled="
                                busy ||
                                (dreamDraft.chosen.length >= 3 && !dreamDraft.chosen.includes(a))
                            "
                        />
                        {{ a }}
                    </label>
                </fieldset>
                <label>
                    {{ labels.fragments }}
                    <input v-model="dreamDraft.text" :disabled="busy" />
                </label>
                <button
                    :disabled="busy || dreamDraft.chosen.length !== 3 || !dreamDraft.text.trim()"
                    @click="submitDream()"
                >
                    {{ labels.settle }}
                </button>
            </template>
        </div>
    </section>
</template>

<style scoped>
.card-layout .infiltration {
    grid-area: infiltration;
}
.card-layout .infiltration .scroll > label {
    margin-bottom: 4px;
}
.card-layout .infiltration input:not([type]) {
    flex: 1;
}

.sheet label {
    display: flex;
    align-items: center;
    gap: 6px;
}
.sheet label input:not([type='checkbox']) {
    margin-left: auto;
}
</style>
