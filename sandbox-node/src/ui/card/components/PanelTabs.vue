<script setup lang="ts">
import { TabsRoot, TabsList, TabsTrigger, TabsContent } from 'reka-ui';

defineProps<{ label: string; tabs: { value: string; label: string; count: string | number }[] }>();
const active = defineModel<string>({ required: true });
</script>
<template>
    <TabsRoot v-model="active" class="tabs" :unmount-on-hide="false">
        <TabsList class="switch" :aria-label="label">
            <TabsTrigger v-for="tab in tabs" :key="tab.value" :value="tab.value">
                {{ tab.label }}
                <small>{{ tab.count }}</small>
            </TabsTrigger>
        </TabsList>
        <TabsContent v-for="tab in tabs" :key="tab.value" :value="tab.value" class="page">
            <slot :name="tab.value" />
        </TabsContent>
    </TabsRoot>
</template>
<style scoped>
.tabs,
.page:not([hidden]) {
    width: 100%;
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
}
.tabs {
    gap: 10px;
}
.page:not([hidden]) {
    gap: 18px;
}
.switch {
    width: 100%;
    display: flex;
    gap: clamp(16px, 2vw, 32px);
    font-family: var(--serif);
}
.switch button {
    padding: 0 0 6px;
    font-size: 19px;
    color: var(--muted);
    border-bottom: 2px solid transparent;
}
.switch button[data-state='active'] {
    font-weight: bold;
    color: var(--ink);
    border-color: var(--gold);
}
.switch small {
    letter-spacing: 0.05em;
    margin-left: 4px;
    font-weight: normal;
}
</style>
