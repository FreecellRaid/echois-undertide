<script setup>
import { usePanelView } from '../../panelView.js';
const { card, canAct, fragment, busy, recordFragment } = usePanelView();
</script>
<template>
    <section class="fragments">
        <h2>怪诞碎片</h2>
        <div class="scroll">
            <ul v-if="card.fragments.length">
                <li v-for="f in card.fragments" :key="f.id">
                    {{ f.description }}
                    <small>{{ f.source }}</small>
                    <slot name="actions" :fragment="f" />
                </li>
            </ul>
            <p v-else>还没有记录碎片。</p>
        </div>
        <div v-if="canAct" class="fragment-entry">
            <input
                aria-label="碎片描述"
                v-model="fragment"
                placeholder="写下怪诞的细节"
                @keydown.enter="!$event.isComposing && !busy && fragment.trim() && recordFragment()"
            />
            <button type="button" @click="recordFragment()" :disabled="busy || !fragment.trim()">
                记录碎片
            </button>
        </div>
    </section>
</template>
