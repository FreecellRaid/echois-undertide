<script setup lang="ts">
import { ref, watch } from "vue";
import type { useBroadcast } from "./broadcast.ts";

const props = defineProps<{ feed: ReturnType<typeof useBroadcast> }>();
const { author, text } = props.feed;
const pane = ref<HTMLElement>();
watch([author, text], () => pane.value?.scrollTo(0, 0), { flush: "post" });
</script>
<template>
    <div ref="pane" class="subtitle" aria-live="polite" aria-atomic="true" tabindex="0">
        <b v-if="author && text">{{ author }}</b>
        <p>{{ text || "…" }}</p>
    </div>
</template>
<style scoped>
.subtitle {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 12px 18px;
    background: #211849;
    color: white;
    box-shadow: var(--well);
    font:
        17px/1.65 "PingFang SC",
        "Microsoft YaHei",
        "Noto Sans CJK SC",
        sans-serif;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
}
b {
    color: #ffc2e3;
}
</style>
