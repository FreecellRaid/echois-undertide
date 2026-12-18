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
    min-width: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    text-align: right;
    padding: 9px 22px;
    font-weight: bold;
    letter-spacing: 0.12em;
}
/* 新增和编辑碎片时，按钮颜色由手记组件指定。 */
.journal-actions :slotted(.gold:not(.add)) {
    border: 1px solid #544b2b;
    background: var(--gold);
    color: #242b28;
}
</style>
