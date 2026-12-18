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
/* 按钮由各面板通过插槽传入，碎片按钮保留自己的配色。 */
.journal-actions :slotted(.gold) {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    font-weight: bold;
    border-radius: 4px;
    min-width: 0;
}
.journal-actions :slotted(.gold:not(.add)) {
    background: var(--gold);
    color: var(--accent-ink);
    border: 1px solid var(--accent-ink);
}

:slotted(.secondary) {
    border-radius: 4px;
    background-color: var(--accent);
    width: 42px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--paper);
}
:slotted(.secondary:hover) {
    background-color: var(--accent-ink);
}
</style>
