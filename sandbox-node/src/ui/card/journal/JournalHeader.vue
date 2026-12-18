<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };

defineProps({ title: String, name: String });
</script>
<template>
    <header>
        <div>{{ title }}</div>
        <h2>{{ name || labels.title }}</h2>
    </header>
</template>
<style scoped>
h2 {
    font-size: 2em;
    line-height: 1.25;
    letter-spacing: 0.09em;
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
}
header {
    max-width: 100%;
}
</style>
