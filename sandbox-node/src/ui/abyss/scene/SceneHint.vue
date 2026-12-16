<script setup lang="ts">
defineProps({ inverse: Boolean });
</script>
<template>
    <Teleport to="body">
        <div class="hint" :class="{ inverse }" role="tooltip"><slot /></div>
    </Teleport>
</template>
<style scoped>
.hint {
    --surface: var(--paper);
    position: fixed;
    left: 0;
    bottom: 7.5vh;
    z-index: 8;
    pointer-events: none;
    font-size: clamp(13px, min(1.25vw, 2.22vh), 26px);
    --fade: min(6em, 18vw);
    padding: 0.45em var(--fade) 0.45em 1em;
    max-width: min(32em, 90vw);
    overflow-wrap: anywhere;
    background: linear-gradient(
        to right,
        var(--surface),
        color-mix(in srgb, var(--surface) 92%, transparent) calc(100% - var(--fade)),
        transparent
    );
}
.inverse {
    --surface: var(--inverse);
    color: var(--paper);
}
</style>
