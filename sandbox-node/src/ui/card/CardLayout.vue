<script setup>
import { usePanelView } from '../../panelView.js';
import CharacterRoster from './CharacterRoster.vue';
import FragmentLog from './FragmentLog.vue';
import InfiltrationPanel from './InfiltrationPanel.vue';
import MoodCheck from './MoodCheck.vue';
import ProgressHeader from './ProgressHeader.vue';
const { message, card, names } = usePanelView();
</script>
<template>
    <main>
        <CharacterRoster />
        <ProgressHeader />
        <p role="status" v-if="message">{{ message }}</p>
        <template v-if="card">
            <MoodCheck />
            <InfiltrationPanel />
            <FragmentLog />
        </template>
        <p class="empty" v-else>{{ names.length ? '正在读取角色…' : '等待房间中的玩家角色' }}</p>
    </main>
</template>
<style src="./card.css"></style>
