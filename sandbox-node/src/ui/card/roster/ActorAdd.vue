<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };

import type { Settings } from '../settings/useSettings.ts';
import { shape } from '../../shared/avatar.ts';
import ActorPicker from '../components/ActorPicker.vue';
import AnchoredPopover from '../components/AnchoredPopover.vue';
const props = defineProps<{ settings: Settings }>();
const { draft, roster, saving, setRoster } = props.settings;
const { adding, loading, rosterError } = props.settings;
</script>
<template>
    <AnchoredPopover v-if="draft" v-model:open="adding" :label="labels.roomActors">
        <template #trigger>
            <button class="plus" :aria-label="labels.addActor" :disabled="saving">
                <span :style="{ borderRadius: shape(labels.addActor) }">＋</span>
            </button>
        </template>
        <div v-if="loading || rosterError" class="popover" role="status">
            {{ rosterError || labels.loading }}
            <button :aria-label="labels.close" @click="adding = false">×</button>
        </div>
        <ActorPicker
            v-else
            class="popover"
            embedded
            :disabled="saving"
            :label="labels.roomActors"
            :options="draft.available"
            :pcs="draft.pcs"
            :selected="roster"
            :automatic="draft.config.room === null"
            @change="setRoster"
            @escape="adding = false"
        >
            <template #header>
                <header>
                    {{ labels.roomActors }}
                    <button :aria-label="labels.close" @click="adding = false">×</button>
                </header>
            </template>
            <template #footer>
                <button class="done" @click="adding = false">{{ labels.done }}</button>
            </template>
        </ActorPicker>
    </AnchoredPopover>
</template>
<style scoped>
.plus {
    width: var(--actor-width);
}
.plus span {
    display: grid;
    place-items: center;
    width: var(--portrait-width);
    height: var(--portrait-height);
    overflow: hidden;
    margin: 6px auto 9px;
    outline: 1px dashed var(--rule);
    outline-offset: 3px;
    background: color-mix(in srgb, var(--rule) 12%, transparent);
    font-size: 36px;
    transition: transform 0.35s;
}
.plus:hover span {
    transform: rotate(4deg) translateY(-3px);
}
.popover {
    max-height: min(480px, 85vh);
    width: 310px;
    overflow: auto;
    padding: 18px;
    margin: 0;
    text-align: right;
}
header {
    font-size: 20px;
    display: flex;
    justify-content: space-between;
    font-weight: bold;
    margin-bottom: 10px;
}
.done {
    margin-top: 12px;
    font-size: 18px;
    color: var(--accent);
}
@media (max-width: 570px) {
    .plus span {
        font-size: 24px;
    }
    .popover {
        width: min(310px, 75vw);
    }
}
</style>
