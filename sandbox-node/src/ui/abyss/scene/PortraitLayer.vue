<script setup lang="ts">
import Silhouette from './Silhouette.vue';
defineProps<{ source: string; gender: string; inverted: boolean }>();
</script>
<template>
    <div class="diver" :class="{ inverted }">
        <img v-if="source" :src="source" alt="" />
        <Silhouette v-else :gender="gender" />
    </div>
</template>
<style scoped>
.diver.inverted {
    filter: invert(1) drop-shadow(-4px 0 5px #f9517366) drop-shadow(4px 0 6px #65ffff55);
}
.diver {
    position: absolute;
    inset: 0;
    pointer-events: none;
    transition: filter 1.1s;
    z-index: 3;
    margin: auto;
    width: 265px;
    height: 375px;
    color: var(--diver-color);
    filter: drop-shadow(1px -2px 5px #b6e4dc33);
}
.diver > * {
    width: 100%;
    height: 100%;
    object-fit: contain;
    animation: sink var(--sink-time) ease-in-out infinite alternate;
}
.refracted > * {
    filter: url(#portrait-water);
}
@keyframes sink {
    from {
        transform: var(--sink-start);
    }
    to {
        transform: var(--sink-end);
    }
}
</style>
