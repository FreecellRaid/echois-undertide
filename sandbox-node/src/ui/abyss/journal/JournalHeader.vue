<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };

defineProps({ title: String, name: String });
</script>
<template>
    <header>
        <small>{{ title }}</small>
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
    max-width: 100%;
}
h1,
header small {
    margin-right: -0.08em;
}
</style>
