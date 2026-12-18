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
.journal-actions :slotted(.gold) {
    flex: 1;
    width: auto;
    min-width: 0;
}
</style>
