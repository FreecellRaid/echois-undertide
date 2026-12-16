<script setup lang="ts">
import labels from '../../resources/labels.json' with { type: 'json' };

import DryingActions from './DryingActions.vue';
import { usePanelView } from '../../composables/panel.ts';
const { action, actionLabel, name, card, busy, selected, canAct, toggleMood, actOnSelection } =
    usePanelView();
</script>
<template>
    <section v-if="card" class="check">
        <h2>
            {{ labels.moodCheck }}
            <small>{{ name }}</small>
        </h2>
        <div class="scroll">
            <div
                v-for="[region, title] in [
                    ['pool', labels.pool],
                    ['growth', labels.growth],
                ]"
                :key="region"
            >
                <h3 v-if="card.moods.some((m) => m.region === region)">{{ title }}</h3>
                <div class="grid">
                    <button
                        v-for="m in card.moods.filter((m) => m.region === region)"
                        :key="m.alias"
                        class="mood"
                        :disabled="
                            busy || (m.state === 2 && !selected.includes(m.alias)) || !canAct
                        "
                        :aria-pressed="selected.includes(m.alias)"
                        @click="toggleMood(m.alias)"
                    >
                        <b>{{ m.alias }}</b>
                        <small v-if="selected.includes(m.alias)">
                            〔{{ selected.indexOf(m.alias) + 1 }}〕
                        </small>
                        <small>
                            {{ [labels.normal, labels.wet, labels.sunk, labels.exempt][m.state] }}
                        </small>
                        <span>{{ m.text }}</span>
                    </button>
                </div>
            </div>
        </div>
        <div class="check-actions" v-if="canAct">
            <button class="primary" :disabled="busy || !action" @click="actOnSelection()">
                {{ actionLabel }}
                <template v-if="action?.aliases.length">· {{ action.aliases.join('、') }}</template>
            </button>
            <DryingActions :key="name" />
        </div>
    </section>
</template>
<style scoped>
.check-actions {
    display: flex;
    gap: 6px;
    align-items: center;
}
.check-actions .primary {
    flex: 1;
    min-width: 0;
}
.check {
    grid-area: check;
}
.grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(135px, 100%), 1fr));
    gap: 5px;
}
.mood {
    text-align: left;
}
.mood span {
    display: block;
    font-size: 13px;
}
.mood small {
    float: right;
}
.mood[aria-pressed='true'],
.primary {
    background: var(--gold);
    color: #272215;
}
.primary {
    align-self: flex-start;
    max-width: 100%;
    overflow-wrap: anywhere;
}
h2 small {
    font: 13px system-ui;
}
</style>
