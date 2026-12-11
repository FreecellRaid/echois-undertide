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
                <DialogClose id="closePicker"
                    ><CloseCircleIcon aria-hidden="true" />关闭</DialogClose
                >
            </div>
            <label
                >搜索原句或别名<input
                    id="query"
                    ref="searchInput"
                    v-model="query"
                    type="search"
            /></label>
            <label
                >面向<select id="filter" v-model="filter">
                    <option value="">全部</option>
                    <option>亮</option>
                    <option>暗</option>
                </select></label
            >
            <div id="options">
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
