<script setup lang="ts">
import labels from '../../resources/labels.json' with { type: 'json' };

import type { VisibilityMode } from '../../types/models.ts';
import { computed, ref } from 'vue';
import { usePanelView } from '../../composables/panel.ts';

const { scopeSettings, setScope } = usePanelView();
const dialog = ref<HTMLDialogElement | null>(null),
    settings = ref<Awaited<ReturnType<typeof scopeSettings>> | null>(null),
    viewer = ref(''),
    mode = ref<VisibilityMode>('default');
const checked = ref<string[]>([]),
    error = ref(''),
    saving = ref(false);
const options = computed(() =>
    viewer.value ? settings.value!.rendered : [...settings.value!.pcs, ...settings.value!.npcs],
);
function loadSelection() {
    const { config, pcs } = settings.value!;
    const rule = config.viewers.find((r) => r.viewer === viewer.value);
    const saved = viewer.value ? rule?.names : config.room;
    mode.value = rule?.mode ?? (saved == null ? 'default' : 'custom');
    checked.value = [...(saved ?? pcs)];
    error.value = '';
}
async function open() {
    dialog.value?.showModal();
    try {
        settings.value = await scopeSettings();
        viewer.value = '';
        loadSelection();
    } catch (e) {
        error.value = (e as Error).message;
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
        dialog.value?.close();
    } catch (e) {
        error.value = (e as Error).message;
    } finally {
        saving.value = false;
    }
}
</script>
<template>
    <button @click="open">
        <slot>{{ labels.settings }}</slot>
    </button>
    <dialog ref="dialog" :aria-label="labels.scope">
        <div class="settings-fields">
            <h2>{{ labels.scope }}</h2>
            <template v-if="settings">
                <label>
                    {{ labels.editScope }}
                    <select v-model="viewer" @change="loadSelection">
                        <option value="">{{ labels.roster }}</option>
                        <option v-for="pc in settings.pcs" :key="pc" :value="pc">
                            {{ pc }}{{ labels.visibleSuffix }}
                        </option>
                    </select>
                </label>
                <label>
                    {{ labels.visibility }}
                    <select v-model="mode">
                        <option value="default">
                            {{ viewer ? labels.defaultRule : labels.automatic }}
                        </option>
                        <option v-if="viewer" value="all">{{ labels.all }}</option>
                        <option v-if="viewer" value="pc">{{ labels.pcOnly }}</option>
                        <option value="custom">{{ labels.custom }}</option>
                    </select>
                </label>
                <fieldset v-if="mode === 'custom'">
                    <legend>{{ labels.custom }}</legend>
                    <label v-for="n in options" :key="n">
                        <input type="checkbox" :value="n" v-model="checked" />
                        {{ n }} · {{ settings.pcs.includes(n) ? 'PC' : 'NPC' }}
                    </label>
                </fieldset>
                <p v-if="viewer">{{ labels.scopeHelp }}</p>
            </template>
            <p v-if="error" role="alert">{{ error }}</p>
            <footer>
                <button type="button" @click="dialog?.close()">{{ labels.close }}</button>
                <button type="button" :disabled="saving || !settings" @click="save">
                    {{ labels.save }}
                </button>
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
