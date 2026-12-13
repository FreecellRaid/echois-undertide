<script setup>
import PanelLayout from './ui/index.js';
import { providePanelView } from './panelView.js';

const props = defineProps({ panel: { type: Object, required: true } });
providePanelView(props.panel, window.EI);
</script>
<template><PanelLayout /></template>
