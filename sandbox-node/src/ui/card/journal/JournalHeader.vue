<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };

defineProps<{ title?: string; name: string; wetCount?: number; dreaming?: boolean }>();
</script>
<template>
    <header>
        <div v-if="title">{{ title }}</div>
        <div class="identity">
            <h2 :title="name">{{ dreaming ? labels.infiltration : name || labels.title }}</h2>
            <div
                v-if="name && wetCount !== undefined"
                class="meter"
                :title="labels.wetCount + wetCount"
            >
                <span>
                    {{ dreaming ? labels.damp : labels.infiltration }}
                    <b>{{ Math.min(3, wetCount) }} / 3</b>
                </span>
                <i v-for="n in 3" :key="n" :class="{ filled: n <= wetCount }"></i>
            </div>
        </div>
    </header>
</template>
<style scoped>
header {
    width: 100%;
}
h2 {
    font-size: 2em;
    line-height: 1.25;
    letter-spacing: 0.09em;
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
}
.identity {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
}
.meter {
    display: grid;
    flex: none;
    grid-template-columns: repeat(3, 1fr);
    gap: 4px;
    color: var(--accent);
    font-size: 14px;
}
.meter span {
    grid-column: 1 / -1;
    white-space: nowrap;
}
.meter b {
    margin-left: 4px;
}
.meter i {
    height: 6px;
    border: 1px solid var(--rule);
}
.meter .filled {
    background: var(--gold);
    border-color: currentColor;
}
</style>
