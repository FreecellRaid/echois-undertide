<script setup lang="ts">
import { computed, ref, nextTick } from "vue";
import { usePanelView } from "../../../composables/panel.ts";
import { describeMood } from "../../shared/moodDescription.ts";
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
const bin = ref<HTMLElement>();
const input = ref<HTMLTextAreaElement>();
const full = computed(() => draft.value.chosen.length === 3);
const drag = ref<{ id: number; alias: string; x: number; y: number; over: boolean }>();
function start(event: PointerEvent, alias: string) {
    if (
        !event.isPrimary ||
        event.button !== 0 ||
        drag.value ||
        !canAct.value ||
        busy.value ||
        full.value
    )
        return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    drag.value = { id: event.pointerId, alias, x: event.clientX, y: event.clientY, over: false };
}
function move(event: PointerEvent) {
    const current = drag.value;
    if (!current || current.id !== event.pointerId) return;
    current.x = event.clientX;
    current.y = event.clientY;
    const rect = bin.value?.getBoundingClientRect();
    current.over =
        !!rect &&
        current.x >= rect.left &&
        current.x <= rect.right &&
        current.y >= rect.top &&
        current.y <= rect.bottom;
}
function drop(event: PointerEvent) {
    if (drag.value?.id !== event.pointerId) return;
    move(event);
    const { over, alias } = drag.value;
    drag.value = undefined;
    if (over) discard(alias);
}
function discard(alias: string) {
    const chosen = draft.value.chosen;
    if (
        !canAct.value ||
        busy.value ||
        full.value ||
        chosen.includes(alias) ||
        !card.value?.wet.includes(alias)
    )
        return;
    chosen.push(alias);
    if (full.value) nextTick(() => input.value?.focus());
}
function reset() {
    draft.value.chosen = [];
    draft.value.text = "";
}
</script>
<template>
    <section class="tape">
        <h2>它们还记得你……</h2>
        <template v-if="canAct && retryNeeded">
            <p>写入结果尚未确认，请核对本次渗透</p>
            <button class="commit" :disabled="busy" @click="retryDream()">
                {{ labels.retry }}
            </button>
        </template>
        <template v-else-if="error">
            <p role="alert">{{ error }}</p>
            <button class="commit" @click="$emit('refresh')">重新读取角色卡</button>
        </template>
        <template v-else-if="card?.infiltrationDue">
            <p v-if="canAct" class="instruction" role="status">
                {{ full ? "填写怪诞碎片，或重置后重新选择" : "将 3 个潮湿的心境拖入回收站" }}
            </p>
            <p v-else role="status">等待 {{ name }} 或 DK 结算渗透……</p>
            <div class="pool" :class="{ full }">
                <button
                    v-for="m in wet"
                    :key="m.alias"
                    :class="{
                        gone: draft.chosen.includes(m.alias),
                        dragging: drag?.alias === m.alias,
                    }"
                    :style="
                        drag?.alias === m.alias
                            ? { left: drag.x + 'px', top: drag.y + 'px' }
                            : undefined
                    "
                    :disabled="!canAct || busy || full || draft.chosen.includes(m.alias)"
                    :title="describeMood(m, '\n')"
                    :aria-label="m.alias + '，' + m.text + '，拖入回收站或按回车键'"
                    @pointerdown="start($event, m.alias)"
                    @pointermove="move"
                    @pointerup="drop"
                    @lostpointercapture="drag = undefined"
                    @pointercancel="drag = undefined"
                    @click="if (!$event.detail) discard(m.alias);"
                >
                    <svg viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">
                        <path fill="#5c2637" d="M1 5h2V3h10v2h2v2h14v2h2v16H1z" />
                        <path fill="#c58b35" d="M2 6h2V4h8v2h2v2h14v3H2z" />
                        <path fill="#ffe6a0" d="M2 10h28v13H2z" />
                        <path fill="#eab448" d="M3 11h27v12H3z" />
                        <path fill="#a26137" d="M3 20h5v1h4v-2h6v2h5v-1h7v4H3z" />
                        <path fill="#572137" d="M15 12h2v2h1v2h1v3h-1v1h-4v-1h-1v-3h1v-2h1z" />
                        <path fill="#bb6451" d="M6 23h2v4H6zm17 0h3v2h-1v4h-2z" />
                        <path class="drop" fill="#ff8c78" d="M6 28h2v2H6z" />
                    </svg>
                    <span>{{ m.alias }}</span>
                </button>
            </div>
            <div
                v-if="!full"
                ref="bin"
                class="bin"
                :class="{ over: drag?.over }"
                role="img"
                aria-live="polite"
                :aria-label="'回收站，已放入 ' + draft.chosen.length + ' / 3'"
                title="拖入三个湿格"
            >
                <svg viewBox="0 0 40 44" shape-rendering="crispEdges" aria-hidden="true">
                    <g class="lid">
                        <path fill="currentColor" d="M3 8h5V6h6V3h12v3h6v2h5v4H3z" />
                        <path fill="#5d2637" d="M16 5h8v2h-8zM4 10h32v2H4z" />
                    </g>
                    <path fill="currentColor" d="M6 13h28v8h-1v8h-1v8h-1v3H9v-3H8v-8H7v-8H6z" />
                    <path fill="#713044" d="M8 15h24v5h-1v9h-1v7h-1v2H11v-2h-1v-7H9v-9H8z" />
                    <path fill="#2d1526" d="M10 16h20v5h-1v9h-1v6H12v-6h-1v-9h-1z" />
                    <path
                        fill="currentColor"
                        d="M12 23h2v-2h3v-1h6v1h3v2h2v2h-2v2h-3v1h-6v-1h-3v-2h-2z"
                    />
                    <path fill="#311022" d="M18 21h4v6h-4z" />
                    <path
                        v-for="i in 3"
                        :key="i"
                        :fill="i <= draft.chosen.length ? '#ff786d' : '#724153'"
                        :d="'M' + (9 + i * 6) + ' 31h4v3h-4z'"
                    />
                </svg>
            </div>
            <div v-else-if="canAct" class="fragment-entry">
                <textarea
                    ref="input"
                    v-model="draft.text"
                    rows="3"
                    required
                    :disabled="busy"
                    aria-label="填写怪诞碎片"
                    placeholder="填写怪诞碎片"
                />
                <div class="submit">
                    <button type="button" class="commit reset" :disabled="busy" @click="reset">
                        重置
                    </button>
                    <button
                        type="button"
                        class="commit"
                        :disabled="busy || !draft.text.trim()"
                        @click="submitDream()"
                    >
                        {{ busy ? "写入中…" : "提交" }}
                    </button>
                </div>
            </div>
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
h2 {
    font-size: clamp(22px, 3vw, 32px);
    text-shadow:
        2px 0 #b4274a,
        -2px 0 #116a70;
    margin: 16px 0 5px;
}
.instruction {
    color: #edbfb8;
    font:
        14px/1.6 system-ui,
        sans-serif;
}
h2,
.tape p {
    text-align: center;
}
.pool {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 10px;
    margin: 24px auto 28px;
}
.pool button {
    width: 100px;
    min-height: 100px;
    display: grid;
    justify-items: center;
    align-content: start;
    color: #ffe9c4;
    cursor: grab;
    user-select: none;
    touch-action: none;
}
.pool button.gone {
    visibility: hidden;
}
.pool.full button.gone {
    visibility: visible;
    opacity: 0.75;
    text-decoration: line-through;
    color: #ffbfba;
}
.pool.full button.gone svg {
    filter: grayscale(1) sepia(1) hue-rotate(310deg);
    opacity: 0.55;
}
.pool button:disabled {
    cursor: default;
}
.pool button.dragging {
    cursor: grabbing;
    z-index: 2;
    color: #fff;
}
.pool button.dragging svg {
    position: fixed;
    left: inherit;
    top: inherit;
    transform: translate(-50%, -50%);
    pointer-events: none;
}
.pool button.dragging span {
    visibility: hidden;
}
.pool svg {
    width: 64px;
    filter: drop-shadow(3px 4px #070610);
}
.pool button:hover:enabled {
    color: #ffb099;
}
.pool button:hover:enabled svg {
    filter: drop-shadow(0 0 9px #fa536655);
}
.bin {
    display: grid;
    place-items: center;
    width: 150px;
    height: 142px;
    margin: auto;
    color: #f3b4a9;
}
.bin svg {
    width: 88px;
    filter: drop-shadow(3px 4px #070610);
}
.bin.over {
    color: #fff1c7;
    background: radial-gradient(#bc18395c, transparent 70%);
}
.bin.over .lid {
    transform: translateY(-3px);
}
.drop {
    animation: drip 2.4s steps(4) infinite;
}
@keyframes drip {
    75% {
        transform: translateY(-2px);
    }
    100% {
        transform: translateY(3px);
    }
}
@media (prefers-reduced-motion: reduce) {
    .drop {
        animation: none;
    }
}
.fragment-entry {
    max-width: 540px;
    margin: auto;
}
.commit.reset {
    background: #c9aaba;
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
    justify-content: center;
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
