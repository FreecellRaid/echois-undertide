<script setup lang="ts">
import labels from '../../resources/labels.json' with { type: 'json' };

import { ruleFor } from '../../domain/scope.ts';
import { computed, ref } from 'vue';
import { usePanelView } from '../../composables/panel.ts';

const { scopeSettings, setScope } = usePanelView();
const dialog = ref<HTMLDialogElement | null>(null),
    settings = ref<Awaited<ReturnType<typeof scopeSettings>> | null>(null),
    viewer = ref(''),
    automatic = ref(true);
const checked = ref<string[]>([]),
    error = ref(''),
    saving = ref(false);
const options = computed(() =>
    viewer.value ? settings.value!.rendered : [...settings.value!.pcs, ...settings.value!.npcs],
);
function loadSelection() {
    const { config, pcs } = settings.value!;
    const saved = viewer.value ? ruleFor(config, viewer.value) : config.room;
    automatic.value = saved == null;
    checked.value = [...(saved ?? pcs)];
    error.value = '';
}
function selectNames(names: string[]) {
    automatic.value = false;
    checked.value = [...names];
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
            automatic.value ? null : checked.value.filter((n) => options.value.includes(n)),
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
                    <select v-model="automatic">
                        <option :value="true">
                            {{ viewer ? labels.defaultRule : labels.automatic }}
                        </option>
                        <option :value="false">{{ labels.custom }}</option>
                    </select>
                </label>
                <div class="shortcuts">
                    <button type="button" @click="selectNames(options)">{{ labels.all }}</button>
                    <button type="button" @click="selectNames(settings.pcs)">
                        {{ labels.pcOnly }}
                    </button>
                    <button
                        v-if="viewer && options.includes(viewer)"
                        type="button"
                        @click="selectNames([viewer])"
                    >
                        {{ labels.selfOnly }}
                    </button>
                </div>
                <fieldset v-if="!automatic">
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
.shortcuts,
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
