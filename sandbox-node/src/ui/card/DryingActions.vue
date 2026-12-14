<script setup>
import { computed, ref } from 'vue';
import { usePanelView } from '../../panelView.js';

const { card, name, busy, selected, wind, dry } = usePanelView();
const dialog = ref(null);
const target = computed(() => wet.value.find((m) => m.别名 === selected.value[0]));
const sunkOnly = ref(false);
const wet = computed(() => card.value.moods.filter((m) => m.state === 1));
const poolWet = computed(() => wet.value.filter((m) => m.区域 === 'pool').length);
const sunk = computed(
    () => card.value.moods.filter((m) => m.区域 === 'pool' && m.state === 2).length,
);

function open() {
    sunkOnly.value = false;
    dialog.value.showModal();
}
function submit() {
    dialog.value.close();
    dry(sunkOnly.value);
}
</script>

<template>
    <button
        :disabled="busy || !target"
        :title="target ? '风干 · ' + target.别名 : '请先选中一个湿格，多选只处理第一项'"
        @click="wind()"
    >
        <slot name="wind" />
        风干
    </button>
    <button :disabled="busy || !(poolWet || sunk)" @click="open()">
        <slot name="sun" />
        晾干
    </button>
    <dialog ref="dialog" aria-labelledby="drying-title">
        <h2 id="drying-title">{{ name }} · 晾干</h2>
        <p>
            本夜潮汐池有 {{ sunkOnly ? 0 : poolWet }} 个湿格恢复正常，{{ sunk }}
            个沉底心境变为湿格。
        </p>
        <label v-if="sunk">
            <input type="checkbox" v-model="sunkOnly" />
            按聊天提示续跑，仅处理剩余沉底格
        </label>
        <footer>
            <button @click="dialog.close()">取消</button>
            <button :disabled="busy || !(sunk || (!sunkOnly && poolWet))" @click="submit()">
                {{ sunkOnly ? '继续晾干' : '确认晾干' }}
            </button>
        </footer>
    </dialog>
</template>

<style scoped>
dialog {
    width: min(390px, 90vw);
    max-height: 85vh;
    color: var(--ink);
    background: var(--sheet);
    border: 1px solid var(--rule);
}
dialog::backdrop {
    background: #16151266;
}
footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
}
</style>
