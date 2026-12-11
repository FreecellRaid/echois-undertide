<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
    DialogRoot,
    DialogOverlay,
    DialogContent,
    DialogTitle,
    DialogClose,
} from "reka-ui";
import { CloseCircleIcon } from "@solar-icons/vue/bold-duotone/close-circle";
import { norm } from "../model";
import type { Mood } from "../model";

const props = defineProps<{ moods: Mood[]; trigger?: HTMLElement }>();
const emit = defineEmits<{ choose: [mood: Mood] }>();
const pickerOpen = defineModel<boolean>("open", { required: true });
const query = ref("");
const filter = ref("");
const searchInput = ref<HTMLInputElement>();
watch(
    pickerOpen,
    (open) => {
        if (open) {
            query.value = "";
            filter.value = "";
        }
    },
    { flush: "sync" },
);
const options = computed(() =>
    props.moods.filter(
        (row) =>
            (!filter.value || row.aspect === filter.value) &&
            norm(row.text + " " + row.alias).includes(norm(query.value)),
    ),
);
</script>

<template>
    <DialogRoot v-model:open="pickerOpen">
        <DialogOverlay class="picker-overlay" />
        <DialogContent
            class="picker-dialog"
            :aria-describedby="undefined"
            @open-auto-focus.prevent="searchInput?.focus()"
            @close-auto-focus.prevent="trigger?.focus()"
        >
            <div class="dialog-head">
                <DialogTitle as="h2">选择预设心境</DialogTitle>
                <DialogClose class="picker-close" aria-label="关闭"
                    ><CloseCircleIcon aria-hidden="true"
                /></DialogClose>
            </div>
            <label
                >搜索心境或心境简称<input
                    class="picker-query"
                    ref="searchInput"
                    v-model="query"
                    type="search"
            /></label>
            <label
                >面向<select class="picker-filter" v-model="filter">
                    <option value="">全部</option>
                    <option>亮</option>
                    <option>暗</option>
                </select></label
            >
            <div class="picker-options">
                <button
                    v-for="(row, i) in options"
                    :key="row.id || i"
                    @click="emit('choose', row)"
                >
                    {{ row.aspect }} · {{ row.text }}　({{ row.alias }})
                </button>
                <p v-if="!options.length">没有匹配的心境</p>
            </div>
        </DialogContent>
    </DialogRoot>
</template>

<style scoped>
.picker-dialog {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    z-index: 4;
    overflow: auto;
    background: var(--sheet);
    color: var(--ink);
    width: min(92vw, 500px);
    max-height: 84vh;
    padding: 20px;
    border: 1px solid var(--ink);
    box-shadow: 4px 4px 0 var(--ink);
}
.dialog-head {
    display: flex;
    align-items: center;
    gap: 8px;
    justify-content: space-between;
}
.picker-options {
    overflow: auto;
    max-height: 46vh;
}
.picker-options button {
    display: block;
    text-align: start;
    width: 100%;
    margin: 4px 0;
}
</style>
