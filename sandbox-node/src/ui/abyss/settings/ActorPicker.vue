<script setup>
import { computed, onMounted, ref } from 'vue';
const props = defineProps({
    embedded: Boolean,
    overview: Boolean,
    options: Array,
    pcs: Array,
    selected: Array,
    self: String,
    mode: String,
    label: String,
});
const emit = defineEmits(['change']);
const query = ref(''),
    expanded = ref(false),
    input = ref(null);
onMounted(() => {
    if (props.embedded) input.value.focus();
});
const entries = computed(() => {
    const { options, pcs, selected, self, mode } = props;
    const list = [
        { kind: 'all', label: '所有', checked: mode === 'all', names: options },
        {
            kind: 'pc',
            label: '仅 PC',
            checked: mode === 'pc',
            names: options.filter((n) => pcs.includes(n)),
        },
    ];
    if (self)
        list.push(
            {
                kind: 'custom',
                label: '仅自己',
                checked: mode === 'custom' && selected.length === 1 && selected.includes(self),
                names: [self],
            },
            { kind: 'default', label: '默认', checked: mode === 'default', names: [] },
        );
    for (const name of options)
        list.push({
            kind: 'actor',
            label: name,
            checked: selected.includes(name),
            locked: name === self,
            role: pcs.includes(name) ? 'PC' : 'NPC',
        });
    const search = query.value.trim().toLowerCase().replace(/\s/g, '');
    return list.filter((item) => item.label.toLowerCase().replace(/\s/g, '').includes(search));
});
function choose(names, mode = 'custom') {
    emit('change', names, mode);
    query.value = '';
}
function pick(item, typed = false) {
    if (item.locked) return;
    if (item.kind !== 'actor') choose([...item.names], item.kind);
    else if (!typed && item.checked) choose(props.selected.filter((n) => n !== item.label));
    else if (!item.checked) choose([...props.selected, item.label]);
    else query.value = '';
}
function commit() {
    const text = query.value.trim();
    if (!text) return;
    const match =
        entries.value.find((item) => item.label === text) ??
        (entries.value.length === 1 ? entries.value[0] : null);
    if (match) return pick(match, true);
    const tokens = text.split(/[\s,，、]+/).filter(Boolean);
    const found = tokens.filter((n) => props.options.includes(n));
    if (!found.length) return;
    choose([...new Set([...props.selected, ...found])]);
    query.value = tokens.filter((n) => !found.includes(n)).join('、');
}
function type(e) {
    if (e.isComposing) return;
    expanded.value = true;
    if (/[,，、]$/.test(e.target.value)) commit();
}
const summary = computed(() => {
    if (props.mode === 'default') return props.overview ? '默认 · 全览' : '默认 · 全部 PC';
    if (props.mode === 'pc') return '仅 PC';
    if (props.mode === 'all') return '所有';
    if (props.selected.length === 1 && props.selected[0] === props.self) return '仅自己';
    return props.selected.length > 2
        ? '已选 ' + props.selected.length + ' 人'
        : props.selected.join('、');
});
function collapse() {
    expanded.value = false;
    query.value = '';
}
function blur(e) {
    if (!e.currentTarget.contains(e.relatedTarget)) collapse();
}
</script>
<template>
    <div class="picker" :class="{ embedded }" @focusout="blur" @keydown.esc="collapse">
        <div class="search">
            <span v-if="!embedded">{{ label }}</span>
            <input
                ref="input"
                v-model="query"
                :aria-label="label"
                :aria-expanded="embedded || expanded"
                :title="selected.join('、')"
                :placeholder="expanded || embedded ? '搜索或输入多个角色名' : summary"
                @focus="expanded = true"
                @click="expanded = true"
                @input="type"
                @keydown.enter.prevent="!$event.isComposing && commit()"
            />
            <button
                type="button"
                v-if="!embedded"
                :aria-label="'展开' + label"
                @click="expanded ? collapse() : input.focus()"
            >
                ⌄
            </button>
        </div>
        <div class="menu" v-if="embedded || expanded" @mousedown.prevent>
            <div class="options">
                <button
                    v-for="item in entries"
                    :key="item.kind + ':' + item.label"
                    type="button"
                    :disabled="item.locked"
                    :aria-pressed="item.checked"
                    @click="pick(item)"
                >
                    <span>{{ item.label }}{{ item.locked ? '（本人）' : '' }}</span>
                    <small v-if="item.role">{{ item.role }}</small>
                    <span class="tick">{{ item.checked ? '✓' : '' }}</span>
                </button>
                <p v-if="!entries.length">没有匹配的选项</p>
            </div>
            <button v-if="!embedded" class="done" @click="collapse">
                完成 · {{ selected.length }} 人
            </button>
        </div>
    </div>
</template>
<style scoped>
.picker {
    position: relative;
    font-size: 17px;
    margin-top: 12px;
}
.search {
    display: flex;
    align-items: center;
    gap: 6px;
}
.search span {
    font-weight: bold;
    flex: none;
}
.search input {
    flex: 1;
    width: 0;
    text-align: right;
}
.embedded input {
    text-align: left;
}
.search input::placeholder {
    color: var(--muted);
    opacity: 1;
}
.search button {
    width: 22px;
}
.menu {
    position: absolute;
    top: 100%;
    right: 0;
    width: 100%;
    z-index: 2;
    padding: 10px;
    background: var(--sheet);
    border: 1px solid var(--rule);
    box-shadow: 0 10px 18px #0002;
}
.embedded .menu {
    position: static;
    padding: 0;
    border: none;
    box-shadow: none;
}
.options {
    max-height: 204px;
    overflow: auto;
    text-align: left;
    overscroll-behavior: contain;
}
.embedded .options {
    max-height: 320px;
}
.options button {
    display: flex;
    gap: 8px;
    align-items: center;
    width: 100%;
    padding: 3px 8px;
    overflow-wrap: anywhere;
    text-align: left;
}
.options small {
    margin-left: auto;
    font-size: 13px;
}
.tick {
    min-width: 1em;
    margin-left: auto;
}
small + .tick {
    margin-left: 0;
}
.options button:hover,
.options button[aria-pressed='true'] {
    color: var(--accent);
    background: color-mix(in srgb, var(--rule) 12%, transparent);
}
.done {
    margin-top: 8px;
    color: var(--accent);
}
</style>
