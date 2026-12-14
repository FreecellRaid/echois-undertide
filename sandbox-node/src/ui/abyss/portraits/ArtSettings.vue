<script setup>
import { ref, watch } from 'vue';
import Sheet from '../components/Sheet.vue';
import { portraitRow } from './portraits.js';
import { usePanelView } from '../../../panelView.js';
const props = defineProps({ portraits: Object });
const { current, defaultImage, preview, save } = props.portraits;
const { name } = usePanelView();
const speed = defineModel('speed'),
    light = defineModel('light');
const open = ref(false),
    draft = ref(null),
    error = ref(''),
    saving = ref(false);
watch(open, (show) => {
    error.value = '';
    if (show)
        draft.value = {
            row: { ...portraitRow(name.value), ...current.value },
            fallback: defaultImage.value,
        };
    preview.value = show ? draft.value : null;
});
watch(name, () => (open.value = false));
async function commit() {
    saving.value = true;
    try {
        await save(draft.value.row, draft.value.fallback);
        open.value = false;
    } catch (e) {
        error.value = e.message;
    } finally {
        saving.value = false;
    }
}
</script>
<template>
    <Sheet title="立绘与场景" icon="gallery" side v-model="open">
        <template #label><span>立绘</span></template>
        <template v-if="draft">
            <label>
                默认图片
                <input v-model.trim="draft.fallback" placeholder="echois-文件名" />
            </label>
            <template v-if="name">
                <label>
                    {{ name }}立绘
                    <input v-model.trim="draft.row.图片" placeholder="留空使用默认图片" />
                </label>
                <label
                    v-for="[key, min, max, step] in [
                        ['缩放', 0.2, 3, 0.05],
                        ['横向偏移', -360, 360, 1],
                        ['纵向偏移', -270, 270, 1],
                    ]"
                    :key="key"
                >
                    {{ key }} {{ draft.row[key] }}
                    <input
                        type="range"
                        :min="min"
                        :max="max"
                        :step="step"
                        v-model.number="draft.row[key]"
                    />
                </label>
                <button @click="draft.row = portraitRow(name)">恢复角色默认值</button>
            </template>
            <p v-if="error" role="alert">{{ error }}</p>
            <button class="gold" @click="commit" :disabled="saving">保存立绘配置</button>
            <hr />
            <h3>本机画面</h3>
            <label>
                游动速度
                <input type="range" min="0" max="2" step=".1" v-model.number="speed" />
            </label>
            <label>
                光照强度
                <input type="range" min="0" max="2" step=".1" v-model.number="light" />
            </label>
        </template>
    </Sheet>
</template>

<style scoped>
hr {
    width: 100%;
    border: 0;
    border-top: 1px solid var(--rule);
}
input[type='range'] {
    width: 130px;
}
label {
    display: flex;
    align-items: center;
    gap: 6px;
}
label input {
    margin-left: auto;
}
</style>
