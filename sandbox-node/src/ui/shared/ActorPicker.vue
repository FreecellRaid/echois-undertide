<script setup lang="ts">
import labels from '../../resources/labels.json' with { type: 'json' };

import { computed, ref } from 'vue';
import {
    ComboboxRoot,
    ComboboxAnchor,
    ComboboxInput,
    ComboboxTrigger,
    ComboboxPortal,
    ComboboxContent,
    ComboboxItem,
    ComboboxItemIndicator,
} from 'reka-ui';
import type { VisibilityMode } from '../../types/models.ts';
type Option = { label: string; checked: boolean; locked?: boolean; role?: string } & (
    | { kind: 'actor' }
    | { kind: VisibilityMode; names: string[] }
);
const props = defineProps<{
    embedded?: boolean;
    disabled?: boolean;
    overview?: boolean;
    options: string[];
    pcs: string[];
    selected: string[];
    self?: string;
    mode: VisibilityMode;
    label: string;
}>();
const emit = defineEmits<{ change: [names: string[], mode: VisibilityMode]; escape: [] }>();
const query = ref('');
const expanded = ref(false);
function keyOf(item: Option) {
    return item.kind + ':' + item.label;
}
const choices = computed(() => {
    const { options, pcs, selected, self, mode } = props;
    const list: Option[] = [
        { kind: 'all', label: labels.all, checked: mode === 'all', names: options },
        {
            kind: 'pc',
            label: labels.pcOnly,
            checked: mode === 'pc',
            names: options.filter((n) => pcs.includes(n)),
        },
    ];
    if (self)
        list.push(
            {
                kind: 'custom',
                label: labels.selfOnly,
                checked: mode === 'custom' && selected.length === 1 && selected.includes(self),
                names: [self],
            },
            { kind: 'default', label: labels.defaultRule, checked: mode === 'default', names: [] },
        );
    for (const name of options)
        list.push({
            kind: 'actor',
            label: name,
            checked: selected.includes(name),
            locked: name === self,
            role: pcs.includes(name) ? 'PC' : 'NPC',
        });
    return list;
});
const checked = computed(() => choices.value.filter((item) => item.checked).map(keyOf));
const entries = computed(() => {
    const search = query.value.trim().toLowerCase().replace(/\s/g, '');
    return choices.value.filter((item) =>
        item.label.toLowerCase().replace(/\s/g, '').includes(search),
    );
});
function choose(names: string[], mode: VisibilityMode = 'custom') {
    emit('change', names, mode);
    query.value = '';
}
function pick(item: Option, typed = false) {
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
function updateQuery(value: string) {
    query.value = value;
    if (/[,，、]$/.test(value)) commit();
}
function confirmTyped(event: KeyboardEvent) {
    if (event.isComposing || !query.value.trim()) return;
    // 多名输入和精确匹配沿用原来的追加规则，方向键选中的其他候选交给 Reka。
    if (
        entries.value.length > 1 &&
        !entries.value.some((item) => item.label === query.value.trim())
    )
        return;
    event.stopPropagation();
    event.preventDefault();
    commit();
}
const summary = computed(() => {
    if (props.mode === 'default') return props.overview ? labels.defaultOverview : labels.defaultPC;
    if (props.mode === 'pc') return labels.pcOnly;
    if (props.mode === 'all') return labels.all;
    if (props.selected.length === 1 && props.selected[0] === props.self) return labels.selfOnly;
    return props.selected.length > 2
        ? labels.selectedPrefix + props.selected.length + labels.peopleSuffix
        : props.selected.join('、');
});
</script>
<template>
    <div class="picker" :class="{ embedded }">
        <ComboboxRoot
            multiple
            ignore-filter
            :disabled="disabled"
            :model-value="checked"
            :open="embedded || expanded"
            open-on-focus
            open-on-click
            :reset-search-term-on-select="false"
            :reset-search-term-on-blur="!embedded"
            @update:open="expanded = $event"
        >
            <slot name="header" />
            <ComboboxAnchor class="search" @keydown.enter.capture="confirmTyped">
                <span v-if="!embedded">{{ label }}</span>
                <ComboboxInput
                    :model-value="query"
                    @update:model-value="updateQuery"
                    :auto-focus="embedded"
                    :aria-label="label"
                    :title="selected.join('、')"
                    :placeholder="expanded || embedded ? labels.search : summary"
                />
                <ComboboxTrigger v-if="!embedded" :aria-label="labels.expand + label">
                    ⌄
                </ComboboxTrigger>
            </ComboboxAnchor>
            <ComboboxPortal to="#book" :disabled="embedded">
                <ComboboxContent
                    as-child
                    :aria-label="label"
                    :position="embedded ? 'inline' : 'popper'"
                    position-strategy="absolute"
                    align="end"
                    :side-offset="4"
                    :collision-padding="12"
                    @escape-key-down="embedded && emit('escape')"
                >
                    <div class="menu">
                        <div class="options">
                            <ComboboxItem
                                v-for="item in entries"
                                :key="keyOf(item)"
                                :value="keyOf(item)"
                                :text-value="item.label"
                                class="option"
                                :disabled="item.locked"
                                @select="pick(item)"
                            >
                                <span>
                                    {{ item.label }}{{ item.locked ? labels.selfMarker : '' }}
                                </span>
                                <small v-if="item.role">{{ item.role }}</small>
                                <span class="tick">
                                    <ComboboxItemIndicator>✓</ComboboxItemIndicator>
                                </span>
                            </ComboboxItem>
                            <p v-if="!entries.length">{{ labels.noOptions }}</p>
                        </div>
                        <button
                            v-if="!embedded"
                            class="done"
                            @click="
                                expanded = false;
                                query = '';
                            "
                        >
                            {{ labels.donePrefix }}{{ selected.length }} {{ labels.people }}
                        </button>
                    </div>
                </ComboboxContent>
            </ComboboxPortal>
            <slot name="footer" />
        </ComboboxRoot>
    </div>
</template>
<style scoped>
.picker {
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
.embedded {
    margin-top: 0;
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
    width: var(--reka-combobox-trigger-width);
    font-size: 17px;
    text-align: right;
    z-index: 20;
    padding: 10px;
    background: var(--sheet);
    border: 1px solid var(--rule);
    box-shadow: 0 10px 18px #0002;
}
.embedded .menu {
    width: 100%;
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
.option {
    cursor: pointer;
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
.option[data-disabled] {
    cursor: default;
    opacity: 0.47;
}
.option[data-highlighted] {
    outline: 1px solid var(--accent);
    outline-offset: -1px;
}
.option[data-highlighted],
.option[aria-selected='true'] {
    color: var(--accent);
    background: color-mix(in srgb, var(--rule) 12%, transparent);
}
.done {
    margin-top: 8px;
    color: var(--accent);
}
</style>
