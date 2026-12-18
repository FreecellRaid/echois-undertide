<script setup lang="ts">
import messages from '../../../resources/messages.json' with { type: 'json' };
import labels from '../../../resources/labels.json' with { type: 'json' };

import type { Fragment } from '../../../types/models.ts';
import ActionBar from '../components/ActionBar.vue';
import { ref, nextTick } from 'vue';
import { usePanelView } from '../../../composables/panel.ts';
import Solar from '../components/Solar.vue';

const {
    editing,
    host,
    canAct,
    busy,
    card,
    fragment,
    editFragment,
    submitFragment,
    removeFragment,
    canUndoDelete,
    undoDelete,
} = usePanelView();
const list = ref<HTMLElement | null>(null);
const entry = ref<HTMLTextAreaElement | null>(null);

function edit(item: Fragment) {
    editFragment(item);
    nextTick(() => entry.value?.focus());
}
async function submit() {
    if (busy.value) return;
    if (!fragment.value.trim()) {
        entry.value?.focus();
        host.toast(messages.fragmentRequired);
        return;
    }
    const adding = !editing.value;
    await submitFragment();
    if (adding && !fragment.value) list.value?.scrollTo({ top: list.value.scrollHeight });
}
</script>

<template>
    <section v-if="card" class="notes" :aria-label="labels.journalFragments">
        <div class="entries" ref="list">
            <p v-if="!card.fragments.length">{{ labels.noNotes }}</p>
            <article
                v-for="item in card.fragments"
                :key="item.index"
                :class="{ selected: editing?.index === item.index }"
            >
                <button
                    v-if="canAct"
                    :aria-label="labels.deleteFragment + item.description"
                    :disabled="busy || !!editing"
                    @click="removeFragment(item)"
                >
                    <Solar icon="close-circle" />
                </button>
                <button
                    v-if="canAct"
                    class="text"
                    :aria-pressed="editing?.index === item.index"
                    :disabled="busy"
                    @click="edit(item)"
                >
                    {{ item.description }}
                </button>
                <div v-else class="text">{{ item.description }}</div>
            </article>
        </div>
        <!-- Sandboxed frames can block native form submission before the submit event. -->
        <div v-if="canAct">
            <textarea
                ref="entry"
                v-model="fragment"
                :aria-label="editing ? labels.editFragment : labels.addFragment"
                :placeholder="editing ? labels.editFragment : labels.writeFragment"
                rows="2"
                :disabled="busy"
                @keydown.enter.exact.prevent="!$event.isComposing && submit()"
                @keydown.esc="!busy && !$event.isComposing && (editing = null)"
            />
            <ActionBar>
                <button
                    v-if="editing"
                    class="secondary cancel"
                    :disabled="busy"
                    @click="editing = null"
                >
                    {{ labels.cancel }}
                </button>
                <button
                    v-else
                    class="secondary"
                    :title="labels.undoDelete"
                    :aria-label="labels.undoDelete"
                    :disabled="busy || !canUndoDelete"
                    @click="undoDelete"
                >
                    <Solar icon="undo-left" />
                </button>
                <button
                    type="button"
                    class="gold add"
                    :disabled="busy || (!!editing && !fragment.trim())"
                    @click="submit"
                >
                    <Solar icon="stars" />
                    {{ editing ? labels.confirmEdit : labels.addFragment }}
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
    display: flex;
    flex-direction: row-reverse;
    align-items: center;
    gap: 10px;
}
article.selected {
    background: color-mix(in srgb, currentColor 10%, transparent);
    border-radius: 4px;
}
article svg {
    margin: 0;
}
.cancel {
    font-size: 15px;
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
