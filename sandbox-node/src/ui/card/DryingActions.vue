<script setup>
import { computed, ref } from 'vue';
import { usePanelView } from '../../panelView.js';

const { card, name, busy, wind, dry } = usePanelView();
const dialog = ref(null);
const mode = ref('');
const sunkOnly = ref(false);
const wet = computed(() => card.value.moods.filter((m) => m.state === 1));
const poolWet = computed(() => wet.value.filter((m) => m.区域 === 'pool').length);
const sunk = computed(
    () => card.value.moods.filter((m) => m.区域 === 'pool' && m.state === 2).length,
);

function open(action) {
    mode.value = action;
    sunkOnly.value = false;
    dialog.value.showModal();
}
function submit(alias) {
    dialog.value.close();
    if (mode.value === '风干') wind(alias);
    else dry(sunkOnly.value);
}
</script>

<template>
    <button :disabled="busy || !wet.length" @click="open('风干')">
        <slot name="wind" />
        风干
    </button>
    <button :disabled="busy || !(poolWet || sunk)" @click="open('晾干')">
        <slot name="sun" />
        晾干
    </button>
    <dialog ref="dialog" aria-labelledby="drying-title">
        <h2 id="drying-title">{{ name }} · {{ mode }}</h2>
        <template v-if="mode === '风干'">
            <p>选择一个湿格恢复正常</p>
            <button
                class="choice"
                v-for="m in wet"
                :key="m.别名"
                :disabled="busy"
                @click="submit(m.别名)"
            >
                <b>{{ m.别名 }}</b>
                · {{ m.区域 === 'pool' ? '潮汐池' : '成长圈' }}
                <br />
                {{ m.原句 }}
            </button>
        </template>
        <template v-else>
            <p>
                本夜潮汐池有 {{ sunkOnly ? 0 : poolWet }} 个湿格恢复正常，{{ sunk }}
                个沉底心境变为湿格。
            </p>
            <label v-if="sunk">
                <input type="checkbox" v-model="sunkOnly" />
                按聊天提示续跑，仅处理剩余沉底格
            </label>
        </template>
        <footer>
            <button @click="dialog.close()">取消</button>
            <button
                v-if="mode === '晾干'"
                :disabled="busy || !(sunk || (!sunkOnly && poolWet))"
                @click="submit()"
            >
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
.choice {
    display: block;
    width: 100%;
    text-align: left;
    margin-top: 6px;
}
.choice:hover {
    background: var(--paper);
}
footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
}
</style>
