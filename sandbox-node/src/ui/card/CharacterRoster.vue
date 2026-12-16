<script setup lang="ts">
import labels from '../../resources/labels.json' with { type: 'json' };

import { usePanelView } from '../../composables/panel.ts';
import ScopeSettings from './ScopeSettings.vue';
const { gm, names, busy, name, selectActor } = usePanelView();
</script>
<template>
    <nav :aria-label="labels.actors" class="roster">
        <ScopeSettings v-if="gm" />
        <h2>{{ labels.actors }}</h2>
        <div class="faces">
            <button
                v-for="n in names"
                :key="n"
                class="face"
                :disabled="busy"
                :aria-label="labels.view + n"
                :aria-pressed="name === n"
                :title="n"
                @click="name !== n && selectActor(n)"
            >
                <span class="portrait" aria-hidden="true">
                    <character :name="n" mode="default"></character>
                </span>
                <span>{{ n }}</span>
            </button>
        </div>
    </nav>
</template>

<style scoped>
.roster {
    grid-area: roster;
    text-align: center;
    min-height: 0;
    display: flex;
    flex-direction: column;
    border-right: 1px solid var(--rule);
    padding-right: 8px;
}
.roster h2 {
    font-size: 15px;
    margin: 8px 0;
}
.faces {
    min-height: 0;
    overflow: auto;
    overflow-wrap: anywhere;
}
.face {
    display: grid;
    justify-items: center;
    gap: 3px;
    width: 100%;
    margin: 0 0 6px;
    padding: 6px 2px;
    background: transparent;
    border-color: transparent;
    overflow-wrap: anywhere;
}
.face[aria-pressed='true'] {
    background: var(--sheet);
    border-color: var(--rule);
    box-shadow: inset 3px 0 var(--gold);
}
.portrait,
character {
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    border-radius: 50%;
    overflow: hidden;
    background: var(--paper);
}
character:empty::after {
    content: attr(name);
    width: 1em;
    white-space: nowrap;
    overflow: hidden;
    font: bold 20px serif;
}
</style>
