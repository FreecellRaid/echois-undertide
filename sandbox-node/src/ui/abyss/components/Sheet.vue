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
        <DialogPortal to="#book-overlays">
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

<style scoped>
.action {
    text-align: left;
}
.veil {
    position: absolute;
    inset: 0;
    background: #081f295c;
    z-index: 20;
}
.veil.preview {
    background: transparent;
}
.sheet {
    color: var(--ink);
    background: var(--sheet);
    border: 1px solid var(--rule);
    padding: 32px;
    max-height: 780px;
    overflow: auto;
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    width: 520px;
    z-index: 21;
    display: grid;
    gap: 18px;
    box-shadow: 0 15px 65px #10292a36;
}
.sheet.side {
    left: auto;
    right: 22px;
    width: 365px;
    transform: translateY(-50%);
}
.sheet .close {
    position: absolute;
    right: 16px;
    top: 28px;
}
.sheet :deep(section h2) {
    display: none;
}
.sheet :deep(button:not(.close, .gold)) {
    border-bottom: 1px solid var(--rule);
    margin: 6px 8px 6px 0;
}
.sheet :deep(fieldset) {
    margin: 16px 0;
    border: 1px solid var(--rule);
}
.sheet :deep(input) {
    max-width: 100%;
}
</style>
