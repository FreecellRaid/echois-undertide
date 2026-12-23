<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue';
import { PopoverRoot, PopoverTrigger, PopoverPortal, PopoverContent } from 'reka-ui';

const narrow = matchMedia('(max-width: 570px)');
const side = ref<'right' | 'bottom'>(narrow.matches ? 'bottom' : 'right');
function updateSide() {
    side.value = narrow.matches ? 'bottom' : 'right';
}
narrow.addEventListener('change', updateSide);
onBeforeUnmount(() => narrow.removeEventListener('change', updateSide));
defineProps<{ label: string }>();
const open = defineModel<boolean>('open', { required: true });
</script>
<template>
    <PopoverRoot v-model:open="open">
        <PopoverTrigger as-child><slot name="trigger" /></PopoverTrigger>
        <!-- 浮层跟随画布缩放，同时避开头像栏的滚动裁切。 -->
        <PopoverPortal to="#layers">
            <PopoverContent
                as-child
                :aria-label="label"
                :side="side"
                :side-offset="16"
                :collision-padding="12"
                position-strategy="absolute"
            >
                <div class="layer"><slot /></div>
            </PopoverContent>
        </PopoverPortal>
    </PopoverRoot>
</template>
<style scoped>
.layer {
    z-index: 20;
    background: var(--sheet);
    border: 1px solid var(--rule);
    box-shadow: 0 14px 40px #0003;
}
</style>
