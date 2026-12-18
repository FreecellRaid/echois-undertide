<script setup lang="ts">
import messages from '../../../resources/messages.json' with { type: 'json' };
import labels from '../../../resources/labels.json' with { type: 'json' };

import type { Fragment } from '../../../types/models.ts';
import ActionBar from '../components/ActionBar.vue';
import { ref, nextTick, watch } from 'vue';
import { usePanelView } from '../../../composables/panel.ts';
import Solar from '../components/Solar.vue';

const {
    gm,
    host,
    canAct,
    busy,
    card,
    fragment,
    recordFragment,
    updateFragment,
    removeFragment,
    canUndoDelete,
    undoDelete,
} = usePanelView();
const editing = ref<(Fragment & { original: string }) | null>(null);

const list = ref<HTMLElement | null>(null);
const entry = ref<HTMLTextAreaElement | null>(null);

watch(
    () => card.value?.fragments,
    (items) => {
        const draft = editing.value;
        if (draft && (!gm.value || items?.[draft.index]?.description !== draft.original))
            editing.value = null;
    },
);

function edit(item: Fragment) {
    editing.value = { ...item, original: item.description };
    nextTick(() => list.value?.querySelector('textarea')?.focus());
}
async function save() {
    const draft = editing.value;
    if (busy.value || !draft?.description.trim()) return;
    const description = draft.description.trim();
    await updateFragment({ ...draft, description });
    if (
        card.value?.fragments.some(
            (item) => item.index === draft.index && item.description === description,
        )
    )
        editing.value = null;
}
async function add() {
    if (busy.value) return;
    if (!fragment.value.trim()) {
        entry.value?.focus();
        host.toast(messages.fragmentRequired);
        return;
    }
    await recordFragment();
    if (!fragment.value) list.value?.scrollTo({ top: list.value.scrollHeight });
}
</script>

<template>
    <section v-if="card" class="notes" :aria-label="labels.journalFragments">
        <div class="entries" ref="list">
            <p v-if="!card.fragments.length">{{ labels.noNotes }}</p>
            <article v-for="item in card.fragments" :key="item.index">
                <template v-if="editing?.index === item.index">
                    <textarea
                        v-model="editing.description"
                        rows="3"
                        :aria-label="labels.editFragment"
                        :disabled="busy"
                        @keydown.enter.exact.prevent="!$event.isComposing && save()"
                        @keydown.esc="editing = null"
                    />
                    <div class="tools">
                        <button :disabled="busy" @click="editing = null">
                            {{ labels.cancel }}
                        </button>
                        <button :disabled="busy || !editing.description.trim()" @click="save">
                            {{ labels.save }}
                        </button>
                    </div>
                </template>
                <template v-else>
                    <div class="heading">
                        <button
                            v-if="gm"
                            :aria-label="labels.deleteFragment + item.description"
                            :disabled="busy || !!editing"
                            @click="removeFragment(item)"
                        >
                            <Solar icon="close-circle" />
                        </button>
                        <button
                            v-if="gm"
                            class="text"
                            :disabled="busy || !!editing"
                            @click="edit(item)"
                        >
                            {{ item.description }}
                        </button>
                        <div v-else class="text">{{ item.description }}</div>
                    </div>
                </template>
            </article>
        </div>
        <!-- Sandboxed frames can block native form submission before the submit event. -->
        <div v-if="canAct">
            <textarea
                ref="entry"
                v-model="fragment"
                :aria-label="labels.newFragment"
                :placeholder="labels.writeFragment"
                rows="2"
                :disabled="busy"
                @keydown.enter.exact.prevent="!$event.isComposing && add()"
            />
            <ActionBar>
                <button
                    v-if="gm"
                    class="secondary"
                    :title="labels.undoDelete"
                    :aria-label="labels.undoDelete"
                    :disabled="busy || !!editing || !canUndoDelete"
                    @click="undoDelete"
                >
                    <Solar icon="undo-left" />
                </button>
                <button type="button" class="gold add" :disabled="busy" @click="add">
                    <Solar icon="stars" />
                    {{ labels.addFragment }}
                </button>
            </ActionBar>
        </div>
    </section>
</template>

<style scoped>
.notes {
    width: 100%;
    min-height: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 18px;
}
.entries {
    flex: 1;
    overflow: auto;
}
article {
    padding: 12px 0;
}
.heading,
.tools {
    display: flex;
    flex-direction: row-reverse;
    align-items: center;
    gap: 10px;
}
.heading svg {
    margin: 0;
}
.tools {
    font-size: 17px;
    gap: 18px;
    margin-top: 6px;
}
.tools button:last-child {
    color: var(--accent);
    font-weight: bold;
}
.text {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    text-align: right;
    width: 100%;
    font-size: 18px;
}
button.text:hover {
    text-decoration: underline;
    text-underline-offset: 5px;
}
p {
    color: var(--muted);
    font-size: 18px;
}
textarea {
    display: block;
    resize: none;
    width: 100%;
    font: inherit;
    font-size: 18px;
    color: inherit;
    background: transparent;
    padding: 6px 0;
    border: 0;
    border-bottom: 1px solid var(--rule);
    text-align: right;
}
textarea:focus {
    outline: none;
    border-color: var(--accent);
}
.journal-actions {
    margin-top: 14px;
}
.add,
.add:hover:not(:disabled) {
    display: flex;
    justify-content: space-between;
    align-items: center;
    text-align: right;
    background: #94d5ca;
    color: #123e40;
    border-color: #386b68;
}
</style>
