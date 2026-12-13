<script setup>
import {
    DialogRoot,
    DialogTrigger,
    DialogPortal,
    DialogOverlay,
    DialogContent,
    DialogClose,
    DialogTitle,
} from 'reka-ui';
import Solar from './Solar.vue';
defineProps({ title: String, icon: String, side: Boolean });
const opened = defineModel({ default: false });
</script>
<template>
    <DialogRoot v-model:open="opened">
        <DialogTrigger class="action" :aria-label="title">
            <Solar :icon="icon" />
            <slot name="label">{{ title }}</slot>
        </DialogTrigger>
        <DialogPortal to="#book">
            <DialogOverlay class="veil" :class="{ preview: side }" />
            <DialogContent class="sheet" :class="{ side }" :aria-describedby="undefined">
                <DialogTitle>{{ title }}</DialogTitle>
                <DialogClose class="close" aria-label="关闭">
                    <Solar icon="close-circle" />
                </DialogClose>
                <slot />
            </DialogContent>
        </DialogPortal>
    </DialogRoot>
</template>
