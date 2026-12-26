<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { Settings } from "../../card/settings/useSettings.ts";
import ActorPicker from "../../card/components/ActorPicker.vue";
import Icon from "../../card/components/Solar.vue";
import labels from "../../../resources/labels.json" with { type: "json" };

const { settings } = defineProps<{ settings: Settings }>();
const { draft, adding, loading, rosterError, saving, setRoster } = settings;
const dialog = ref<HTMLDialogElement>();
// null 表示自动跟随 PC，不能用当前 PC 名单替代。
const selection = ref<string[] | null>(null);
const selected = computed(() => selection.value ?? draft.value?.pcs ?? []);
function open() {
    if (!draft.value) return;
    selection.value = draft.value.config.room?.slice() ?? null;
    adding.value = true;
    dialog.value?.showModal();
}
function finish() {
    setRoster(selection.value);
    adding.value = false;
}
watch(adding, (value) => {
    if (!value) dialog.value?.close();
});
</script>
<template>
    <button class="plus" :aria-label="labels.addActor" :disabled="saving" @click="open">
        <svg aria-hidden="true" viewBox="0 0 24 20" shape-rendering="crispEdges">
            <path fill="#453470" d="M1 1h10v2h11v3h1v13H1z" />
            <path fill="#ffdb7c" d="M2 2h8v2h11v3H2zM2 8h20v10H2z" />
            <path fill="#fff6c6" d="M2 7h20v2H3v8H2z" />
            <path fill="#484399" d="M11 9h2v3h3v2h-3v3h-2v-3H8v-2h3z" />
        </svg>
        {{ labels.addActor }}
    </button>
    <dialog
        ref="dialog"
        class="win add-dialog"
        :aria-label="labels.addActor"
        @cancel.prevent="adding = false"
    >
        <div class="bar">
            <Icon icon="folder" />{{ labels.addActor }}<small>ROSTER.EXE</small
            ><button :aria-label="labels.close" @click="adding = false">×</button>
        </div>
        <p v-if="loading || rosterError" role="status">{{ rosterError || labels.loading }}</p>
        <ActorPicker
            v-else-if="adding && draft"
            embedded
            :label="labels.roomActors"
            :disabled="saving"
            :options="draft.available"
            :pcs="draft.pcs"
            :selected="selected"
            :automatic="selection === null"
            @change="selection = $event"
            @escape="adding = false"
        >
            <template #header
                ><div class="location">
                    <Icon icon="monitor" /> C:&#92;梦境&#92;房间角色
                </div></template
            >
            <template #footer
                ><div class="actions">
                    <span
                        >{{ selection === null ? "自动 · " : "" }}已选
                        {{ selected.length }} 人</span
                    ><button :disabled="saving" @click="finish">{{ labels.done }}</button
                    ><button @click="adding = false">取消</button>
                </div></template
            >
        </ActorPicker>
    </dialog>
</template>
<style scoped>
.plus {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 5px 2px;
    font-size: var(--dream-size);
}
.plus svg {
    width: 40px;
    filter: drop-shadow(2px 2px #c3b5ec);
}
.plus:hover svg {
    transform: translateY(-2px);
}
dialog.add-dialog {
    width: 356px;
    max-width: calc(100vw - 24px);
    max-height: calc(100dvh - 24px);
    border: none;
}
.add-dialog::backdrop {
    background: #24185c33;
}
.add-dialog p {
    padding: 18px;
}
.location,
.actions {
    display: flex;
    gap: 6px;
    align-items: center;
    font-size: var(--dream-size);
}
.location {
    margin-bottom: 8px;
}
.actions {
    margin-top: 10px;
}
.actions span {
    margin-right: auto;
}
.actions button {
    box-shadow: var(--raised);
    padding: 5px 16px;
}
.actions button:first-of-type {
    background: #ffc6e2;
}
.actions button:active {
    box-shadow: var(--well);
}
.add-dialog .picker {
    padding: 10px;
}
.add-dialog :deep(.menu) {
    margin-top: 8px;
    width: 100%;
}
.add-dialog :deep(.options) {
    max-height: min(300px, 100dvh - 196px);
}
</style>
