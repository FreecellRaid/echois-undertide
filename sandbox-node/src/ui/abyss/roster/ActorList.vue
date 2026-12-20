<script setup lang="ts">
import type { Settings } from '../settings/useSettings.ts';
import { usePanelView } from '../../../composables/panel.ts';
import ActorAvatar from './ActorAvatar.vue';
import ActorAdd from './ActorAdd.vue';
import { useInfiltrationFlags } from '../../../composables/useInfiltrationFlags.ts';
const view = usePanelView();
const { name, busy, selectActor } = view;
const infiltrating = useInfiltrationFlags(view, 'abyss');
const props = defineProps<{ settings: Settings }>();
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
        />
        <ActorAdd v-if="admin" :settings="settings" />
    </div>
</template>
<style scoped>
.faces {
    /* 头像和添加按钮共用同一组尺寸。 */
    --actor-width: 96px;
    --portrait-width: 76px;
    --portrait-height: 84px;
    display: grid;
    overflow: auto;
    padding: 22px 9px;
    gap: 22px;
}
</style>
