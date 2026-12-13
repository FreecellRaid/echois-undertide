<script setup>
import { usePanelView } from '../../panelView.js';
import ScopeSettings from './ScopeSettings.vue';
const { gm, names, busy, name, selectActor } = usePanelView();
</script>
<template>
    <nav aria-label="角色" class="roster">
        <ScopeSettings v-if="gm" />
        <h2>角色</h2>
        <div class="faces">
            <button
                v-for="n in names"
                :key="n"
                class="face"
                :disabled="busy"
                :aria-label="'查看' + n"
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
