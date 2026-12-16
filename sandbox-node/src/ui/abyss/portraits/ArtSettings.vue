<script setup>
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
    defaults,
    reset,
    saving,
    dirty,
    error,
} = props.settings;
</script>
<template>
    <aside class="settings" aria-label="设置">
        <slot />
        <fieldset :disabled="saving">
            <template v-if="admin">
                <label class="link">
                    默认立绘
                    <input v-model.trim="draft.image" placeholder="填写链接" />
                </label>
                <template v-if="focus && row">
                    <label class="link">
                        {{ focus }}的立绘
                        <input v-model.trim="row.image" placeholder="填写链接，留空使用默认立绘" />
                    </label>
                    <label
                        v-for="[key, min, max, step] in [
                            ['scale', 0.2, 3, 0.05],
                            ['offsetX', -360, 360, 1],
                            ['offsetY', -270, 270, 1],
                        ]"
                        :key="key"
                    >
                        {{ { scale: '立绘缩放', offsetX: '横向偏移', offsetY: '纵向偏移' }[key] }}
                        <input
                            type="range"
                            :min="min"
                            :max="max"
                            :step="step"
                            v-model.number="row[key]"
                        />
                        <output>{{ row[key] }}</output>
                    </label>
                </template>
                <p v-else>点击左侧 ＋ 添加角色</p>
            </template>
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
            <div v-if="isPC">
                可见角色
                <ActorPicker
                    :key="focus"
                    :self="focus"
                    :overview="draft.overview.includes(focus)"
                    :options="roster"
                    :selected="allowed"
                    :pcs="draft.pcs"
                    :mode="mode"
                    @change="(names, kind) => setRule(kind, names)"
                />
            </div>
            <p v-if="!admin">仅在本机本次打开期间生效。</p>
        </fieldset>
        <p v-if="error" role="alert">{{ error }}</p>
        <button
            class="defaults"
            :disabled="saving"
            title="恢复当前角色的默认立绘、位置及本机画面"
            @click="defaults"
        >
            <Solar icon="refresh" />
            恢复默认
        </button>
        <div class="journal-actions">
            <button
                class="secondary"
                title="重置本次所有修改"
                aria-label="重置本次所有修改"
                :disabled="saving || !dirty"
                @click="reset"
            >
                <Solar icon="undo-left" />
            </button>
            <button class="gold" :disabled="saving" @click="save">
                <Solar icon="settings" />
                保存设置
            </button>
        </div>
    </aside>
</template>
<style scoped>
fieldset {
    font-size: 18px;
    width: 100%;
    min-width: 0;
    flex: 1;
    overflow: auto;
    border: 0;
    border-top: 1px solid var(--rule);
    margin: 0;
    padding: 0 4px 10px;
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
.defaults {
    font-size: 20px;
}
p {
    color: var(--muted);
    font-size: 16px;
    margin-top: 8px;
}
.gold {
    display: flex;
    justify-content: space-between;
    align-items: center;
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
