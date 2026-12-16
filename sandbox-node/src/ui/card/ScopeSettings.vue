<script setup>
import { computed, ref } from 'vue';
import { usePanelView } from '../../panelView.js';

const { scopeSettings, setScope } = usePanelView();
const dialog = ref(null),
    settings = ref(null),
    viewer = ref(''),
    mode = ref('default');
const checked = ref([]),
    error = ref(''),
    saving = ref(false);
const options = computed(() =>
    viewer.value ? settings.value.rendered : [...settings.value.pcs, ...settings.value.npcs],
);
function loadSelection() {
    const { config, pcs } = settings.value;
    const saved = viewer.value
        ? config.viewers.find((r) => r.viewer === viewer.value)?.names
        : config.room;
    const rule = config.viewers.find((r) => r.viewer === viewer.value);
    mode.value = rule?.mode ?? (saved == null ? 'default' : 'custom');
    checked.value = [...(saved ?? pcs)];
    error.value = '';
}
async function open() {
    dialog.value.showModal();
    try {
        settings.value = await scopeSettings();
        viewer.value = '';
        loadSelection();
    } catch (e) {
        error.value = e.message;
    }
}
async function save() {
    saving.value = true;
    try {
        await setScope(
            viewer.value || null,
            mode.value === 'custom' ? checked.value.filter((n) => options.value.includes(n)) : null,
            mode.value,
        );
        dialog.value.close();
    } catch (e) {
        error.value = e.message;
    } finally {
        saving.value = false;
    }
}
</script>
<template>
    <button @click="open"><slot>设置</slot></button>
    <dialog ref="dialog" aria-label="角色范围设置">
        <div class="settings-fields">
            <h2>角色范围设置</h2>
            <template v-if="settings">
                <label>
                    调整范围
                    <select v-model="viewer" @change="loadSelection">
                        <option value="">房间头像栏</option>
                        <option v-for="pc in settings.pcs" :key="pc" :value="pc">
                            {{ pc }}可查看的角色
                        </option>
                    </select>
                </label>
                <label>
                    显示范围
                    <select v-model="mode">
                        <option value="default">{{ viewer ? '默认' : '自动包含全部 PC' }}</option>
                        <option v-if="viewer" value="all">所有</option>
                        <option v-if="viewer" value="pc">仅 PC</option>
                        <option value="custom">自选角色</option>
                    </select>
                </label>
                <fieldset v-if="mode === 'custom'">
                    <legend>自选角色</legend>
                    <label v-for="n in options" :key="n">
                        <input type="checkbox" :value="n" v-model="checked" />
                        {{ n }} · {{ settings.pcs.includes(n) ? 'PC' : 'NPC' }}
                    </label>
                </fieldset>
                <p v-if="viewer">可授权的角色来自房间头像栏。要开放 NPC，请先将其加入头像栏。</p>
            </template>
            <p v-if="error" role="alert">{{ error }}</p>
            <footer>
                <button type="button" @click="dialog.close()">关闭</button>
                <button type="button" :disabled="saving || !settings" @click="save">保存</button>
            </footer>
        </div>
    </dialog>
</template>
<style scoped>
dialog {
    max-height: 85vh;
    width: min(420px, 90vw);
    background: var(--sheet);
    color: var(--ink);
    border: 1px solid var(--rule);
    text-align: left;
}
dialog::backdrop {
    background: #16151266;
}
.settings-fields {
    display: grid;
    gap: 12px;
}
footer {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
}
fieldset {
    max-height: 38vh;
    overflow: auto;
}
</style>
