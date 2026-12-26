<script setup lang="ts">
import { ref, watch } from "vue";
import type { useBroadcast } from "./broadcast.ts";
import Sky from "../shell/Sky.vue";
const preview = import.meta.env.DEV;
const props = defineProps<{ feed: ReturnType<typeof useBroadcast>; portraitOnly: boolean }>();
const { portrait, author, text, scene, image, speaking } = props.feed;
const failed = ref(false);
watch(image, () => (failed.value = false));
</script>
<template>
    <div v-if="portraitOnly" class="portrait" :class="{ speaking }">
        <img
            v-if="portrait && preview"
            class="sample"
            src="../../../../dev/dream-portrait.svg"
            alt="本地示例立绘"
        />
        <character v-else-if="portrait" :key="portrait" :name="portrait" mode="full"></character>
        <span v-else>等待第一位角色登场</span>
        <b v-if="portrait">{{ speaking ? "●" : "○" }} {{ portrait }}</b>
    </div>
    <div v-else class="theatre">
        <img v-if="image && !failed" :src="image" alt="" @error="failed = true" />
        <Sky v-else />
        <strong>{{ scene || "等待场景" }}</strong>
        <div class="subtitle">
            <b v-if="author && text">{{ author }}</b>
            <p>{{ text || "…" }}</p>
        </div>
    </div>
</template>
<style scoped>
.portrait,
.theatre {
    position: relative;
    display: grid;
    place-items: center;
    min-height: 0;
    flex: 1;
    overflow: hidden;
    color: white;
    background: linear-gradient(160deg, #352969, #877ed2 55%, #f7bcca);
    box-shadow: var(--well);
}
img,
character {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: grid;
    place-items: center;
    object-fit: cover;
}
character:empty:before {
    content: attr(name);
    font-size: 38px;
}
.sample {
    object-fit: contain;
    image-rendering: pixelated;
}
.sample,
character {
    filter: brightness(0.55) saturate(0.65);
    transition: filter 0.35s;
}
.speaking .sample,
.speaking character {
    filter: brightness(1.07) drop-shadow(0 0 14px #fff7db88);
}
.portrait b,
strong,
.subtitle {
    position: absolute;
    background: #211849df;
    padding: 6px 12px;
}
.portrait b {
    bottom: 10px;
}
.speaking b {
    color: #fff5a5;
}
strong {
    left: 12px;
    top: 12px;
}
.subtitle {
    bottom: 5%;
    inset-inline: 5%;
    max-height: 45%;
    overflow: auto;
    border: 2px ridge white;
    font:
        17px/1.65 "PingFang SC",
        "Microsoft YaHei",
        "Noto Sans CJK SC",
        sans-serif;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
}
.subtitle b {
    color: #ffc2e3;
}
</style>
