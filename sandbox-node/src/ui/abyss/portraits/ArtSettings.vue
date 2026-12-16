<script setup>
import { portraitRow } from './portraits.js';
import ActorPicker from '../settings/ActorPicker.vue';
import Solar from '../components/Solar.vue';
const props = defineProps({ settings: Object });
const {
    draft,
    admin,
    focus,
    row,
    isPC,
    allowed,
    roster,
    mode,
    setRule,
    save,
    close,
    saving,
    leaving,
    error,
} = props.settings;
</script>
<template>
    <aside class="settings" aria-label="设置">
        <h2>通用设置</h2>
        <fieldset :disabled="saving">
            <h3>本机画面</h3>
            <label>
                游动速度
                <input type="range" min="0" max="2" step=".1" v-model.number="draft.speed" />
                <output>{{ draft.speed.toFixed(1) }}</output>
            </label>
            <label>
                光照强度
                <input type="range" min="0" max="2" step=".1" v-model.number="draft.light" />
                <output>{{ draft.light.toFixed(1) }}</output>
            </label>
            <template v-if="admin">
                <label class="link">
                    默认立绘
                    <input v-model.trim="draft.image" placeholder="echois-文件名" />
                </label>
                <template v-if="focus && row">
                    <h2 :key="focus">
                        {{ focus }}
                        <small>{{ isPC ? 'PC' : 'NPC' }}</small>
                    </h2>
                    <template v-if="isPC">
                        <ActorPicker
                            :key="focus"
                            :self="focus"
                            :overview="draft.overview.includes(focus)"
                            :options="roster"
                            :selected="allowed"
                            :pcs="draft.pcs"
                            :mode="mode"
                            label="可见角色"
                            @change="(names, kind) => setRule(kind, names)"
                        />
                    </template>
                    <label class="link">
                        立绘链接
                        <input v-model.trim="row.图片" placeholder="留空使用默认立绘" />
                    </label>
                    <label
                        v-for="[key, min, max, step] in [
                            ['缩放', 0.2, 3, 0.05],
                            ['横向偏移', -360, 360, 1],
                            ['纵向偏移', -270, 270, 1],
                        ]"
                        :key="key"
                    >
                        {{ key }}
                        <input
                            type="range"
                            :min="min"
                            :max="max"
                            :step="step"
                            v-model.number="row[key]"
                        />
                        <output>{{ row[key] }}</output>
                    </label>
                    <button class="reset" @click="Object.assign(row, portraitRow(focus))">
                        恢复默认立绘与位置
                    </button>
                </template>
                <p v-else>点击左侧 ＋ 添加角色</p>
            </template>
            <p v-else>仅在本机本次打开期间生效。</p>
        </fieldset>
        <p v-if="error" role="alert">{{ error }}</p>
        <div v-if="leaving" class="leave">
            <p>还有未保存的修改</p>
            <button :disabled="saving" @click="leaving = false">继续编辑</button>
            <button :disabled="saving" @click="close">放弃修改</button>
        </div>
        <button class="gold" :disabled="saving" @click="save">
            <Solar icon="settings" />
            保存设置
        </button>
    </aside>
</template>
<style scoped>
.settings {
    font-size: 18px;
}
h2 {
    justify-content: flex-end;
    gap: 10px;
    overflow-wrap: anywhere;
}
fieldset {
    width: 100%;
    min-width: 0;
    flex: 1;
    overflow: auto;
    border: 0;
    border-top: 1px solid var(--rule);
    margin: 0;
    padding: 0 4px 10px;
}
fieldset h2 {
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid var(--rule);
}
h3 {
    margin: 12px 0 6px;
    font-size: 20px;
}
label {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 7px 0;
}
input[type='range'] {
    width: 116px;
    margin-left: auto;
}
output {
    min-width: 38px;
    font-size: 16px;
    font-variant-numeric: tabular-nums;
}
.link {
    display: grid;
    gap: 4px;
    margin: 14px 0;
    font-weight: bold;
}
.link input {
    font-weight: normal;
    text-align: right;
    width: 100%;
}
.reset,
p,
.leave {
    color: var(--muted);
    font-size: 16px;
    margin-top: 8px;
}
.leave button {
    margin-left: 14px;
}
.gold {
    text-align: right;
    font-size: 20px;
}
[role='alert'] {
    color: var(--alert);
    overflow-wrap: anywhere;
    max-height: 80px;
    overflow: auto;
}
</style>
