<script setup lang="ts">
import { computed } from "vue";
import { usePanelView } from "../../../composables/panel.ts";
import labels from "../../../resources/labels.json" with { type: "json" };
defineProps<{ error: string }>();
defineEmits<{ refresh: [] }>();
const {
    name,
    card,
    busy,
    canAct,
    dreamDraft: draft,
    submitDream,
    retryDream,
    retryNeeded,
    message,
} = usePanelView();
const wet = computed(
    () => card.value?.moods.filter((m) => card.value?.wet.includes(m.alias)) ?? [],
);
function choose(alias: string) {
    if (!canAct.value || busy.value) return;
    const selected = draft.value.chosen;
    const i = selected.indexOf(alias);
    if (i >= 0) selected.splice(i, 1);
    else if (selected.length < 3) selected.push(alias);
}
</script>
<template>
    <section class="tape">
        <div class="record">● REC　 /　{{ name }}　·　潮汐池</div>
        <h2>有些东西，跟着你回来了。</h2>
        <template v-if="canAct && retryNeeded">
            <p>写入结果尚未确认，请核对本次渗透。</p>
            <button class="commit" :disabled="busy" @click="retryDream()">
                {{ labels.retry }}
            </button>
        </template>
        <template v-else-if="error">
            <p role="alert">{{ error }}</p>
            <button class="commit" @click="$emit('refresh')">重新读取角色卡</button>
        </template>
        <template v-else-if="card?.infiltrationDue">
            <p v-if="canAct">选择三个湿格沉底　[ {{ draft.chosen.length }} / 3 ]</p>
            <p v-else role="status">等待 {{ name }} 或 DK 完成渗透。结算后会自动返回。</p>
            <div class="pool">
                <button
                    v-for="m in wet"
                    :key="m.alias"
                    :aria-pressed="draft.chosen.includes(m.alias)"
                    :disabled="
                        !canAct ||
                        busy ||
                        (draft.chosen.length === 3 && !draft.chosen.includes(m.alias))
                    "
                    @click="choose(m.alias)"
                >
                    <b>{{ draft.chosen.includes(m.alias) ? "▼" : "◇" }} {{ m.alias }}</b>
                    <span v-if="m.text !== m.alias">{{ m.text }}</span>
                </button>
            </div>
            <form v-if="canAct" @submit.prevent="submitDream()">
                <label
                    >怪诞碎片
                    <textarea
                        v-model="draft.text"
                        rows="3"
                        required
                        :disabled="busy"
                        :placeholder="labels.writeFragment"
                    />
                </label>
                <div class="submit">
                    <span>沉底三格　/　梦的指针 +1</span>
                    <button
                        class="commit"
                        :disabled="busy || draft.chosen.length !== 3 || !draft.text.trim()"
                    >
                        {{ busy ? "写入中…" : labels.sink }}
                    </button>
                </div>
            </form>
        </template>
        <p v-else role="status">正在同步角色卡…</p>
        <p v-if="canAct && message" role="status">{{ message }}</p>
    </section>
</template>
<style scoped>
.tape {
    padding: clamp(16px, 3vw, 34px);
    background: linear-gradient(165deg, #381a2c, #110e18 52%, #211329);
    overflow-wrap: anywhere;
}
.record {
    color: #ff8278;
    letter-spacing: 2px;
    display: flex;
    align-items: center;
    gap: 12px;
}
.record::after {
    content: "";
    flex: 1;
    height: 11px;
    background: repeating-linear-gradient(90deg, #b84b56 0 2px, transparent 2px 5px);
    opacity: 0.6;
}
h2 {
    font-size: clamp(22px, 3vw, 32px);
    text-shadow:
        2px 0 #b4274a,
        -2px 0 #116a70;
    margin: 16px 0;
}
.pool {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(180px, 100%), 1fr));
    gap: 10px;
    margin: 14px 0 22px;
}
.pool button {
    padding: 12px;
    display: grid;
    align-content: start;
    text-align: left;
    gap: 6px;
    border: 1px solid #835465;
    background: #1d1420;
    color: #ffe5d1;
}
.pool button:hover:enabled {
    border-color: #ffad8f;
    color: #ffad8f;
}
.pool button[aria-pressed="true"] {
    background: #71263b;
    border-color: #ffa594;
    box-shadow: inset 0 -4px #ff957b;
}
.pool span {
    color: #e6c3bd;
    font:
        15px/1.5 system-ui,
        sans-serif;
}
textarea {
    display: block;
    width: 100%;
    resize: vertical;
    background: #0c0a10;
    border: 1px solid #995766;
    margin: 6px 0 14px;
    padding: 10px;
    color: #fff1d7;
    font:
        16px/1.6 system-ui,
        sans-serif;
}
.submit {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    color: #edb5a9;
}
.commit {
    background: #ffa58e;
    padding: 8px 24px;
    color: #290e19;
    box-shadow:
        inset 2px 2px #ffe9bf,
        inset -3px -3px #8a3751;
}
.commit:hover:enabled {
    background: #ffe5c8;
    color: black;
}
</style>
