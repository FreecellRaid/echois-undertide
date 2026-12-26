<script setup lang="ts">
import { ref, watch } from "vue";
import type { useBroadcast } from "./broadcast.ts";

const props = defineProps<{ feed: ReturnType<typeof useBroadcast> }>();
const { author, subtitle, text } = props.feed;
const pane = ref<HTMLElement>();
watch([author, subtitle, text], () => pane.value?.scrollTo(0, 0), { flush: "post" });
</script>
<template>
    <div ref="pane" class="terminal" aria-live="polite" aria-atomic="true" tabindex="0">
        <div class="prompt">
            <span aria-hidden="true">C:&#92;</span><b>{{ author || "发言" }}</b
            ><span v-if="author && subtitle.trim()">&#92;{{ subtitle.trim() }}</span
            ><span aria-hidden="true">&gt;</span>
        </div>
        <p>{{ text || "等待发言…" }}<i aria-hidden="true"></i></p>
    </div>
</template>
<style scoped>
.terminal {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 10px 14px;
    background: #050e13;
    color: #ccffe3;
    box-shadow: var(--well);
    font:
        var(--dream-size)/1.5 var(--pixel, "WenQuanYi Bitmap Song 16px"),
        monospace;
    overflow-wrap: anywhere;
    text-shadow: 0 0 5px #47fa9226;
}
.prompt {
    color: #58d6ae;
}
b {
    color: #ffea88;
    font-weight: normal;
}
p {
    margin: 4px 0 0;
    white-space: pre-wrap;
}
i {
    display: inline-block;
    width: 0.5em;
    height: 1em;
    margin-left: 3px;
    vertical-align: -0.125em;
    background: #83ffba;
}
@media (prefers-reduced-motion: no-preference) {
    i {
        animation: blink 1.2s step-end infinite;
    }
}
@keyframes blink {
    50% {
        opacity: 0;
    }
}
</style>
