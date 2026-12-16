<script setup lang="ts">
import type { Panel } from './composables/useSession.ts';
import PanelLayout from '@layout';
import { providePanelView } from './composables/panel.ts';

const props = defineProps<{ panel: Panel }>();
providePanelView(props.panel, window.EI);
</script>
<template><PanelLayout /></template>
