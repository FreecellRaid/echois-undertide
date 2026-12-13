<script setup>
import PanelLayout from '@layout';
import { providePanelView } from './panelView.js';

const props = defineProps({ panel: { type: Object, required: true } });
providePanelView(props.panel, window.EI);
</script>
<template><PanelLayout /></template>
