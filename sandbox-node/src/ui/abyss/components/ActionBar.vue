<template>
    <div class="journal-actions"><slot /></div>
</template>
<style scoped>
.journal-actions {
    display: flex;
    align-items: stretch;
    width: 100%;
    gap: 12px;
}
.journal-actions :slotted(.secondary) {
    flex: 0 0 50px;
    display: grid;
    place-items: center;
    border: 1px solid var(--rule);
}
.journal-actions :slotted(.secondary:hover:not(:disabled)) {
    border-color: var(--accent);
}
.journal-actions :deep(.secondary svg) {
    margin: 0;
}
.journal-actions :slotted(.gold) {
    flex: 1;
    width: auto;
    min-width: 0;
}
</style>
