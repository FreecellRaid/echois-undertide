<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };

import type { Settings } from '../../../composables/useSettings.ts';
import { ref } from 'vue';
import { shape } from './avatar.ts';
import ActorPicker from '../../shared/ActorPicker.vue';
import AnchoredPopover from '../../shared/AnchoredPopover.vue';
const props = defineProps<{ settings: Settings }>();
const { draft, roster, saving, setRoster } = props.settings;
const adding = ref(false);
</script>
<template>
    <AnchoredPopover v-if="draft" v-model:open="adding" :label="labels.roomActors">
        <template #trigger>
            <button class="plus" :aria-label="labels.addActor" :disabled="saving">
                <span :style="{ borderRadius: shape(labels.addActor) }">＋</span>
            </button>
        </template>
        <ActorPicker
            class="popover"
            embedded
            :disabled="saving"
            :label="labels.roomActors"
            :options="draft.available"
            :pcs="draft.pcs"
            :selected="roster"
            :mode="draft.config.room === null ? 'pc' : 'custom'"
            @change="(names, mode) => setRoster(names, mode === 'pc')"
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
.plus span {
    display: grid;
    place-items: center;
    width: 76px;
    height: 84px;
    background: #ccd3c5;
    color: #242b28;
    overflow: hidden;
}
.plus span {
    margin: 6px auto 9px;
    outline: 1px solid var(--rule);
    outline-offset: 3px;
    transition: transform 0.35s;
}
.plus:hover span {
    transform: rotate(4deg) translateY(-3px);
}
.plus {
    width: 96px;
}
.plus span {
    outline-style: dashed;
    background: color-mix(in srgb, var(--rule) 12%, transparent);
    color: inherit;
    font-size: 36px;
}
.popover {
    max-height: 480px;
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
</style>
