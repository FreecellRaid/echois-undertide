<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };

import type { Draft } from '../../../composables/useSettings.ts';
import type { Portrait } from '../../../types/models.ts';
defineProps<{ draft: Draft; focus: string; row?: Portrait }>();
const sliders = [
    ['scale', labels.scale, 0.2, 3, 0.05],
    ['offsetX', labels.offsetX, -360, 360, 1],
    ['offsetY', labels.offsetY, -270, 270, 1],
] as const;
</script>
<template>
    <label class="link">
        {{ labels.defaultPortrait }}
        <input v-model.trim="draft.image" :placeholder="labels.imageUrl" />
    </label>
    <template v-if="focus && row">
        <label class="link">
            {{ focus }}{{ labels.portraitSuffix }}
            <input v-model.trim="row.image" :placeholder="labels.optionalImage" />
        </label>
        <label v-for="[key, label, min, max, step] in sliders" :key="key">
            {{ label }}
            <input type="range" :min="min" :max="max" :step="step" v-model.number="row[key]" />
            <output>{{ row[key] }}</output>
        </label>
    </template>
    <p v-else>{{ labels.addHint }}</p>
</template>
<style scoped>
label {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 7px 0;
}
input[type='range'] {
    width: 116px;
    margin-left: auto;
}
output {
    min-width: 38px;
    font-size: 16px;
    font-variant-numeric: tabular-nums;
}
.link {
    display: grid;
    gap: 4px;
    margin: 14px 0;
    font-weight: bold;
}
.link input {
    font-weight: normal;
    text-align: right;
    width: 100%;
}
p {
    color: var(--muted);
    font-size: 16px;
    margin-top: 8px;
}
</style>
