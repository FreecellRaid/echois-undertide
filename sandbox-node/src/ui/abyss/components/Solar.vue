<script setup lang="ts">
defineProps<{ icon: string }>();
const icons = __SOLAR__;
</script>
<template>
    <svg
        class="solar"
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="24"
        height="24"
        v-html="icons[icon]"
    ></svg>
</template>

<style scoped>
.solar {
    display: inline-block;
    vertical-align: middle;
    margin-right: 9px;
    flex: none;
}
</style>
