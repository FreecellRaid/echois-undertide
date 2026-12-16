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
import { DiceIcon } from "@solar-icons/vue/bold-duotone/dice";
import { norm } from "../model";
import type { Aspect, Mood } from "../model";

const props = defineProps<{ moods: Mood[]; trigger?: HTMLElement }>();
const emit = defineEmits<{ choose: [mood: Mood] }>();
const pickerOpen = defineModel<boolean>("open", { required: true });
const query = ref("");
const filter = ref<Aspect | "">("");
const aspects: Aspect[] = ["亮", "暗"];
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
function chooseRandom() {
    const matches = options.value;
    if (matches.length)
        emit("choose", matches[Math.floor(Math.random() * matches.length)]);
}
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
            <div class="picker-search">
                <div class="picker-search-head">
                    <span>搜索心境或心境简称</span>
                    <div class="picker-actions">
                        <div
                            class="picker-aspects"
                            role="group"
                            aria-label="筛选面向"
                        >
                            <button
                                v-for="aspect in aspects"
                                :key="aspect"
                                type="button"
                                class="mood-palette"
                                :data-aspect="aspect"
                                :aria-pressed="filter === aspect"
                                @click="
                                    filter = filter === aspect ? '' : aspect
                                "
                            >
                                {{ aspect }}面
                            </button>
                        </div>
                        <button
                            class="picker-random"
                            type="button"
                            aria-label="随机选择预设"
                            :disabled="!options.length"
                            @click="chooseRandom"
                        >
                            <DiceIcon aria-hidden="true" />随机
                        </button>
                    </div>
                </div>
                <input
                    class="picker-query"
                    ref="searchInput"
                    v-model="query"
                    type="search"
                    aria-label="搜索心境或心境简称"
                />
            </div>
            <div class="picker-options">
                <button
                    v-for="(row, i) in options"
                    :key="row.id || i"
                    class="mood-palette"
                    :data-aspect="row.aspect"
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
.picker-actions,
.picker-aspects {
    display: flex;
    align-items: center;
    gap: 4px;
}
.picker-search {
    display: grid;
    gap: 5px;
    margin: 9px 0;
}
.picker-search-head {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 4px 8px;
    font-size: 14px;
    font-weight: 550;
}
.picker-actions {
    margin-left: auto;
    flex-wrap: wrap;
}
.picker-actions button,
.picker-close {
    padding-inline: 6px;
    min-height: 32px;
}
.mood-palette[aria-pressed="true"] {
    font-weight: 700;
    border-color: var(--slot-ink);
    box-shadow: inset 0 -2px var(--slot-ink);
}
.picker-actions .mood-palette,
.picker-options .mood-palette {
    background: var(--slot-surface);
    color: var(--slot-ink);
    border-color: var(--slot-rule);
}
.mood-palette:focus-visible {
    outline-color: var(--slot-ink);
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
