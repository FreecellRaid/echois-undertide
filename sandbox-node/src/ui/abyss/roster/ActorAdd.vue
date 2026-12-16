<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };

import type { Settings } from '../../../composables/useSettings.ts';
import { ref } from 'vue';
import { shape } from './avatar.ts';
import ActorPicker from '../settings/ActorPicker.vue';
const props = defineProps<{ settings: Settings }>();
const { draft, roster, saving, setRoster } = props.settings;
const adding = ref(false);
const popTop = ref(0);
function toggleAdd(event: MouseEvent) {
    const el = event.currentTarget as HTMLElement;
    popTop.value = Math.max(20, Math.min(390, el.offsetTop - 85));
    adding.value = !adding.value;
}
</script>
<template>
    <div
        class="add"
        @keydown.esc="adding = false"
        @focusout="
            !($event.currentTarget as HTMLElement).contains($event.relatedTarget as Node | null) &&
            (adding = false)
        "
    >
        <button
            class="plus"
            :aria-label="labels.addActor"
            :aria-expanded="adding"
            :disabled="saving"
            @click="toggleAdd"
        >
            <span :style="{ borderRadius: shape(labels.addActor) }">＋</span>
        </button>
        <fieldset
            v-if="adding && draft"
            class="popover"
            :style="{ top: popTop + 'px' }"
            :disabled="saving"
        >
            <header>
                {{ labels.roomActors }}
                <button :aria-label="labels.close" @click="adding = false">×</button>
            </header>
            <ActorPicker
                embedded
                :label="labels.roomActors"
                :options="draft.available"
                :pcs="draft.pcs"
                :selected="roster"
                :mode="draft.config.room === null ? 'pc' : 'custom'"
                @change="(names, mode) => setRoster(names, mode === 'pc')"
            />
            <button class="done" @click="adding = false">{{ labels.done }}</button>
        </fieldset>
    </div>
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
    position: absolute;
    left: 145px;
    max-height: 480px;
    width: 310px;

    overflow: auto;
    background: var(--sheet);
    border: 1px solid var(--rule);
    box-shadow: 0 14px 40px #0003;
    padding: 18px;
    margin: 0;
    text-align: right;
}
header {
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
