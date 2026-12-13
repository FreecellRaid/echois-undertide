<script setup>
defineProps({ icon: String });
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
