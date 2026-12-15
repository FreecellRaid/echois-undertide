<script setup>
import { ref, nextTick, watch } from 'vue';
import { usePanelView } from '../../panelView.js';
import Solar from './components/Solar.vue';

const { gm, canAct, busy, card, fragment, recordFragment, updateFragment, removeFragment } =
    usePanelView();
const editing = ref(null);
const deleting = ref(null);
const list = ref(null);
const entry = ref(null);
const canEdit = (item) => gm.value && item.source !== '玩家';

watch(
    () => card.value?.fragments,
    (items) => {
        if (!items?.some((item) => item.id === editing.value?.id && canEdit(item)))
            editing.value = null;
        if (!items?.some((item) => item.id === deleting.value && canEdit(item)))
            deleting.value = null;
    },
);

function edit(item) {
    deleting.value = null;
    editing.value = { id: item.id, description: item.description };
    nextTick(() => list.value?.querySelector('textarea')?.focus());
}
async function save() {
    const draft = editing.value;
    if (busy.value || !draft?.description.trim()) return;
    const description = draft.description.trim();
    await updateFragment({ id: draft.id, description });
    if (
        card.value?.fragments.some(
            (item) => item.id === draft.id && item.description === description,
        )
    )
        editing.value = null;
}
async function add() {
    if (busy.value) return;
    if (!fragment.value.trim()) {
        entry.value?.focus();
        window.EI.toast('请先写下怪诞的细节');
        return;
    }
    await recordFragment();
    if (!fragment.value) list.value?.scrollTo({ top: list.value.scrollHeight });
}
</script>

<template>
    <section class="notes" aria-label="怪诞">
        <div class="entries" ref="list">
            <p v-if="!card.fragments.length">还没有记录怪诞。</p>
            <article v-for="item in card.fragments" :key="item.id">
                <template v-if="editing?.id === item.id">
                    <textarea
                        v-model="editing.description"
                        rows="3"
                        aria-label="修改怪诞"
                        :disabled="busy"
                        @keydown.enter.exact.prevent="!$event.isComposing && save()"
                        @keydown.esc="editing = null"
                    />
                    <div class="tools">
                        <button :disabled="busy" @click="editing = null">取消</button>
                        <button :disabled="busy || !editing.description.trim()" @click="save">
                            保存
                        </button>
                    </div>
                </template>
                <template v-else>
                    <div class="heading">
                        <small>{{ item.source || '怪诞' }}</small>
                        <button
                            v-if="canEdit(item)"
                            :aria-label="'删除怪诞：' + item.description"
                            :disabled="busy || !!editing"
                            @click="deleting = item.id"
                        >
                            <Solar icon="close-circle" />
                        </button>
                    </div>
                    <button
                        v-if="canEdit(item)"
                        class="text"
                        title="点击修改"
                        :disabled="busy || !!editing"
                        @click="edit(item)"
                    >
                        {{ item.description }}
                    </button>
                    <div v-else class="text">{{ item.description }}</div>
                    <div v-if="deleting === item.id" class="tools">
                        <button :disabled="busy" @click="deleting = null">取消</button>
                        <button :disabled="busy" @click="removeFragment(item.id)">确认删除</button>
                    </div>
                </template>
            </article>
        </div>
        <!-- Sandboxed frames can block native form submission before the submit event. -->
        <div v-if="canAct">
            <textarea
                ref="entry"
                v-model="fragment"
                aria-label="新怪诞"
                placeholder="写下怪诞的细节"
                rows="2"
                :disabled="busy"
                @keydown.enter.exact.prevent="!$event.isComposing && add()"
            />
            <button type="button" class="gold add" :disabled="busy" @click="add">
                <Solar icon="stars" />
                添加怪诞
            </button>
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
    align-items: center;
    justify-content: flex-end;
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
.add,
.add:hover:not(:disabled) {
    margin-top: 14px;
    text-align: right;
    background: #94d5ca;
    color: #123e40;
    border-color: #386b68;
}
</style>
