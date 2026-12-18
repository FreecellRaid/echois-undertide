<script setup lang="ts">
import messages from '../../../resources/messages.json' with { type: 'json' };
import labels from '../../../resources/labels.json' with { type: 'json' };

import NumberInput from '../../shared/NumberInput.vue';
import ActionBar from '../components/ActionBar.vue';
import { usePanelView } from '../../../composables/panel.ts';
import Solar from '../components/Solar.vue';
import { ref, computed } from 'vue';
const { card, busy, selected, canAct, toggleMood, action, actOnSelection, clearSelection, dry } =
    usePanelView();
const modifier = ref(0);
const secondaryLabel = computed(() =>
    selected.value.length ? labels.clearSelection : labels.dryMood,
);
function clearOrDry() {
    if (!selected.value.length) return dry();
    clearSelection();
    modifier.value = 0;
}
const available = computed(() =>
    card.value?.moods.some((m) => m.region === 'pool' && [1, 2, 3].includes(m.state)),
);

const picks = computed(() =>
    selected.value
        .map((a) => card.value?.moods.find((m) => m.alias === a))
        .filter((m) => m !== undefined),
);
</script>
<template>
    <div class="journal">
        <p v-if="!picks.length">
            {{ canAct ? labels.checkHelp : labels.viewing }}
        </p>
        <TransitionGroup name="drift">
            <button v-for="m in picks" :key="m.alias" class="pick" @click="toggleMood(m.alias)">
                <Solar icon="close-circle" />
                <div>
                    <small v-if="m.state === 1 || m.state === 3">{{ labels.damp }}　</small>
                    <strong>{{ m.alias }}</strong>
                    <br />
                    {{ m.text }}
                </div>
            </button>
        </TransitionGroup>
    </div>
    <div v-if="canAct" class="checks">
        <div class="modifier" v-if="action && !action.wind && picks.length">
            <label for="modifier">{{ labels.modifier }}</label>
            <NumberInput id="modifier" v-model="modifier" />
        </div>

        <ActionBar>
            <button
                class="secondary"
                type="button"
                :title="secondaryLabel"
                :aria-label="secondaryLabel"
                :disabled="busy || (!selected.length && !available)"
                @click="clearOrDry"
            >
                <Solar :icon="selected.length ? 'undo-left' : 'sun'" />
            </button>
            <button
                class="gold"
                :disabled="busy || !action"
                @click="
                    actOnSelection(modifier);
                    modifier = 0;
                "
            >
                <Solar :icon="action?.wind ? 'wind' : 'dice'" />
                {{ action?.wind ? messages.wind : labels.poolCheck }}
            </button>
        </ActionBar>
    </div>
</template>
<style scoped>
.checks {
    width: 100%;
}
.modifier {
    justify-content: flex-end;
    display: flex;
    align-items: center;
    gap: 6px;
}
.journal {
    flex: 1;
    min-height: 0;
    overflow: auto;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: end;
}
.journal p {
    font-size: 18px;
    margin-top: 15px;
    color: var(--muted);
    text-align: end;
}
.pick {
    display: flex;
    flex-direction: row-reverse;
    align-items: center;
    justify-content: end;
    text-align: right;
    margin: 14px 0;
    font-size: 17px;
    width: 100%;
    overflow-wrap: anywhere;
}
.pick strong {
    font-size: 21px;
}
.pick svg {
    margin: 0 0 0 8px;
}
.drift-enter-active {
    transition: 0.32s ease 0.28s;
}
.drift-leave-active {
    transition: 0.25s ease;
}
.drift-enter-from,
.drift-leave-to {
    opacity: 0;
    transform: translateX(-70px);
}
.checks {
    display: grid;
    gap: 14px;
}
.checks .gold {
    text-align: right;
    overflow-wrap: anywhere;
    display: flex;
    justify-content: space-between;
    align-items: center;
}
.journal small {
    margin-right: -0.08em;
}
</style>
