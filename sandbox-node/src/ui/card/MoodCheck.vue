<script setup lang="ts">
import { computed } from 'vue';
import fields from '../../resources/fields.json' with { type: 'json' };
import labels from '../../resources/labels.json' with { type: 'json' };
import type { Card } from '../../types/models.ts';
import { usePanelView } from '../../composables/panel.ts';
const props = defineProps<{ snapshot: Card; editing: boolean; dreaming: boolean }>();
const { busy, canAct, selected, toggleMood, dreamDraft, retryNeeded } = usePanelView();
const picked = computed(() =>
    props.editing ? [] : props.dreaming ? dreamDraft.value.chosen : selected.value,
);
const groups = computed(() =>
    ['pool', 'growth']
        .map((region) => ({
            region,
            title: region === 'pool' ? labels.pool : labels.growth,
            items: props.snapshot.moods.filter((m) => m.region === region),
        }))
        .filter((g) => g.items.length),
);
function disabled(alias: string, state: number) {
    if (props.editing || !canAct.value || busy.value || retryNeeded.value) return true;
    if (props.dreaming)
        return (
            !props.snapshot.wet.includes(alias) ||
            (picked.value.length === 3 && !picked.value.includes(alias))
        );
    return state === 2 && !picked.value.includes(alias);
}
function pick(alias: string) {
    if (!props.dreaming) return toggleMood(alias);
    const chosen = dreamDraft.value.chosen;
    const i = chosen.indexOf(alias);
    if (i >= 0) chosen.splice(i, 1);
    else if (chosen.length < 3) chosen.push(alias);
}
</script>
<template>
    <section class="moods" :class="{ dreaming }">
        <div class="scroll">
            <section v-for="group in groups" :key="group.region">
                <h2>
                    {{ group.title }}
                    <small>{{ String(group.items.length).padStart(2, '0') }}</small>
                </h2>
                <div class="grid" :class="group.region">
                    <button
                        v-for="(m, index) in group.items"
                        :key="m.alias"
                        class="mood"
                        :class="{ shade: m.aspect === fields.dark }"
                        :data-state="m.state"
                        :aria-pressed="picked.includes(m.alias)"
                        :disabled="disabled(m.alias, m.state)"
                        @click="pick(m.alias)"
                    >
                        <em class="slot-number" :aria-hidden="!picked.includes(m.alias)">
                            {{
                                picked.includes(m.alias)
                                    ? picked.indexOf(m.alias) + 1
                                    : String(index + 1).padStart(2, '0')
                            }}
                        </em>
                        <span>
                            <b>{{ m.alias }}</b>
                            <small>
                                {{
                                    [labels.normal, labels.damp, labels.sunk, labels.exemptWet][
                                        m.state
                                    ]
                                }}
                            </small>
                        </span>
                        <p v-if="m.text && m.text !== m.alias">{{ m.text }}</p>
                    </button>
                </div>
            </section>
        </div>
    </section>
</template>

<style scoped>
.moods {
    min-width: 0;
    display: flex;
    flex-direction: column;
    --wave-primary: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 14'%3E%3Cpath d='M0 7C16 1 32 1 48 7S80 13 96 7' fill='none' stroke='black' stroke-width='1'/%3E%3C/svg%3E")
        0 0 / 96px 14px repeat-x;
    --wave-secondary: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 144 14'%3E%3Cpath d='M0 7C24 10 48 10 72 7S120 4 144 7' fill='none' stroke='black' stroke-opacity='.7' stroke-width='1'/%3E%3C/svg%3E")
        0 0 / 144px 14px repeat-x;
}
h2,
.mood span {
    display: flex;
    align-items: center;
}
.scroll {
    /* 将滚动条移到栏间留白，保留心境网格的宽度。 */
    margin-right: calc(var(--column-gap) / -2);
    padding-right: calc(var(--column-gap) / 2);
    overflow: auto;
    min-height: 0;
    scrollbar-width: thin;
    scrollbar-color: var(--rule) transparent;
}
h2 {
    gap: 10px;
    font-size: 18px;
    margin: 11px 0 8px;
}

h2::before {
    content: '';
    width: 8px;
    height: 8px;
    margin-left: 2px;
    transform: rotate(45deg);
    border: 1px solid var(--ink);
    background: var(--gold);
}
h2::after {
    content: '';
    height: 14px;
    background: var(--rule);
    flex: 1;
    mask: var(--wave-primary), var(--wave-secondary);
}
/* 波纹周期是两层遮罩各自宽度的整数倍，循环时首尾相接。 */
h2::after,
.mood:not([data-state='0']) span::after {
    animation: section-wave-drift 12s linear infinite;
}
@keyframes section-wave-drift {
    to {
        mask-position:
            -192px 0,
            144px 0;
    }
}
.grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(138px, 100%), 1fr));
    gap: 8px;
}
/* 心境卡的明暗面配色独立于右侧渗透面板的反色。 */
.mood {
    --slot-surface: #f1eacf;
    --slot-ink: #31291e;
    --slot-rule: #a79566;
    --slot-muted: #63553a;
    --slot-accent: #352c1e;
    --slot-accent-ink: #fff4d3;
    min-height: 82px;
    padding: 10px;
    display: grid;
    align-content: start;
    gap: 10px;
    position: relative;
    isolation: isolate;
    overflow: hidden;
    border: 1px solid var(--slot-rule);
    text-align: left;
    overflow-wrap: anywhere;
    background: var(--slot-surface);
    color: var(--slot-ink);
}
.mood.shade {
    --slot-surface: #e3ce8d;
    --slot-rule: #947c40;
    --slot-muted: #514323;
}
[data-theme='dark'] /* 心境卡的明暗面配色独立于右侧渗透面板的反色。 */
.mood {
    --slot-surface: #544626;
    --slot-ink: #fff6d7;
    --slot-rule: #a78c50;
    --slot-muted: #ecdfb8;
    --slot-accent: #f3dea0;
    --slot-accent-ink: #392d12;
}
[data-theme='dark'] .mood.shade {
    --slot-surface: #3b311b;
    --slot-rule: #877242;
}

.slot-number {
    position: absolute;
    left: -3px;
    bottom: -14px;
    font: 700 76px/1 var(--serif);
    opacity: 0.1;
    font-variant-numeric: tabular-nums;
    pointer-events: none;
    z-index: -1;
}
.mood span {
    gap: 4px;
    flex-wrap: wrap;
    padding-bottom: 6px;
    position: relative;
}
.mood b {
    font: 700 17px/1.4 var(--serif);
}
.mood span::after {
    content: '';
    position: absolute;
    bottom: 0;
    inset-inline: 0;
    height: 1px;
    background: var(--slot-rule);
}
.mood:not([data-state='0']) span::after {
    height: 14px;
    bottom: -6px;
    mask: var(--wave-primary);
}
.mood[data-state='2'] span::after {
    mask: var(--wave-primary), var(--wave-secondary);
}
.mood small {
    font-size: 12px;
    margin-left: auto;
    color: var(--slot-muted);
}
.mood:not([data-state='0']) small {
    padding: 1px 4px;
    border-radius: 2px;
    color: var(--slot-accent-ink);
    background: var(--slot-accent);
}
.mood[data-state='3'] small {
    padding: 0 2px;
    border: 1px dashed currentColor;
    color: var(--slot-ink);
    background: transparent;
    white-space: nowrap;
}
.mood p {
    text-wrap: balance;
    font-size: 13px;
    line-height: 1.5;
    color: var(--slot-muted);
}
.mood:disabled {
    opacity: 1;
}
.dreaming .mood:disabled:not([aria-pressed='true']) {
    opacity: 0.55;
}
.mood:focus-visible {
    outline-color: var(--slot-ink);
}
.mood:hover:enabled {
    color: var(--slot-ink);
    border-color: var(--slot-ink);
}
.mood[aria-pressed='true']::after {
    content: '';
    position: absolute;
    inset: 0;
    z-index: 1;
    background: rgb(255 211 58 / 76%);
    pointer-events: none;
}
.mood[aria-pressed='true'] .slot-number {
    z-index: 2;
    color: #30230a;
    opacity: 1;
}

@media (prefers-reduced-motion: reduce) {
    h2::after,
    .mood:not([data-state='0']) span::after {
        animation: none;
    }
}
@media (max-width: 800px) {
    .grid {
        grid-template-columns: repeat(auto-fill, minmax(min(110px, 100%), 1fr));
    }
}
@media (max-width: 570px) {
    /* 手记换行后，右边不再有栏间留白。 */
    .scroll {
        margin-right: 0;
    }
}
</style>
