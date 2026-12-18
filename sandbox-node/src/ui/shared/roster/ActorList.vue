<script setup lang="ts">
import type { Settings } from '../../../composables/useSettings.ts';
import { usePanelView } from '../../../composables/panel.ts';
import ActorAvatar from './ActorAvatar.vue';
import ActorAdd from './ActorAdd.vue';
import { useInfiltrationFlags } from './useInfiltrationFlags.ts';
const view = usePanelView();
const { name, busy, selectActor } = view;
const infiltrating = useInfiltrationFlags(view);
const props = defineProps<{ settings: Settings; showNames?: boolean }>();
const { admin, roster, draft, focus, changedNames, setRoster, saving } = props.settings;
function select(n: string) {
    if (admin.value && draft.value) draft.value.actor = n;
    else if (n !== name.value) selectActor(n);
}
</script>
<template>
    <div class="faces">
        <ActorAvatar
            v-for="n in roster"
            :key="n"
            :actor="n"
            :focus="focus"
            :flagged="infiltrating(n)"
            :admin="admin"
            :saving="saving"
            :busy="busy"
            :changed="changedNames.includes(n)"
            @select="select(n)"
            @remove="setRoster(roster.filter((x) => x !== n))"
        >
            <div v-if="showNames" class="actor-name">{{ n }}</div>
        </ActorAvatar>
        <ActorAdd v-if="admin" :settings="settings" />
    </div>
</template>
<style scoped>
.faces {
    display: grid;
    overflow: auto;
    padding: 22px 9px;
    gap: 22px;
}
</style>
