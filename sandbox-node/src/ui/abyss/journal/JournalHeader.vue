<script setup lang="ts">
import labels from "../../../resources/labels.json" with { type: "json" };

defineProps({ title: String, name: String });
</script>
<template>
    <header>
        <div class="title">{{ title }}</div>
        <h1>{{ name || labels.title }}</h1>
    </header>
</template>
<style scoped>
h1 {
    font-size: 44px;
    line-height: 1.25;
    letter-spacing: 0.09em;
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
}
header {
    width: 100%;
    padding-bottom: 16px;
}
h1,
.title {
    margin-right: -0.08em;
}
header {
    border-bottom: 1px solid;
}
</style>
