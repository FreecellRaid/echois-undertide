<script setup lang="ts">
import { computed } from 'vue';
import fields from '../../resources/fields.json' with { type: 'json' };
import labels from '../../resources/labels.json' with { type: 'json' };
import type { Card } from '../../types/models.ts';
import { usePanelView } from '../../composables/panel.ts';
import Solar from './components/Solar.vue';
const props = defineProps<{ snapshot: Card; editing: boolean; dreaming: boolean }>();
const { busy, canAct, selected, toggleMood, dreamDraft, retryNeeded } = usePanelView();
const picked = computed(() =>
    props.editing ? [] : props.dreaming ? dreamDraft.value.chosen : selected.value,
);
const groups = computed(() =>
    ['pool', 'growth']
        .map((region) => ({
            region,
            title: region === 'pool' ? labels.pool : labels.growth,
            items: props.snapshot.moods.filter((m) => m.region === region),
        }))
        .filter((g) => g.items.length),
);
function disabled(alias: string, state: number) {
    if (props.editing || !canAct.value || busy.value || retryNeeded.value) return true;
    if (props.dreaming)
        return (
            !props.snapshot.wet.includes(alias) ||
            (picked.value.length === 3 && !picked.value.includes(alias))
        );
    return state === 2 && !picked.value.includes(alias);
}
function pick(alias: string) {
    if (!props.dreaming) return toggleMood(alias);
    const chosen = dreamDraft.value.chosen;
    const i = chosen.indexOf(alias);
    if (i >= 0) chosen.splice(i, 1);
    else if (chosen.length < 3) chosen.push(alias);
}
</script>
<template>
    <section class="moods" :class="{ dreaming }">
        <header>
            <h1>{{ labels.title }}</h1>
            <div class="meter" :title="labels.wetCount + snapshot.wet.length">
                <Solar icon="water" />
                {{ labels.infiltration }}
                <b>{{ Math.min(3, snapshot.wet.length) }} / 3</b>
                <i v-for="n in 3" :key="n" :class="{ filled: n <= snapshot.wet.length }"></i>
            </div>
        </header>
        <div class="scroll">
            <section v-for="group in groups" :key="group.region">
                <h2>
                    {{ group.title }}
                    <small>{{ String(group.items.length).padStart(2, '0') }}</small>
                </h2>
                <div class="grid" :class="group.region">
                    <button
                        v-for="(m, index) in group.items"
                        :key="m.alias"
                        class="mood"
                        :class="{ shade: m.aspect === fields.dark }"
                        :data-state="m.state"
                        :aria-pressed="picked.includes(m.alias)"
                        :disabled="disabled(m.alias, m.state)"
                        @click="pick(m.alias)"
                    >
                        <em class="slot-number" :aria-hidden="!picked.includes(m.alias)">
                            {{
                                picked.includes(m.alias)
                                    ? picked.indexOf(m.alias) + 1
                                    : String(index + 1).padStart(2, '0')
                            }}
                        </em>
                        <span>
                            <b>{{ m.alias }}</b>
                            <small>
                                {{
                                    [labels.normal, labels.damp, labels.sunk, labels.exemptWet][
                                        m.state
                                    ]
                                }}
                            </small>
                        </span>
                        <p v-if="m.text && m.text !== m.alias">{{ m.text }}</p>
                    </button>
                </div>
            </section>
        </div>
    </section>
</template>
