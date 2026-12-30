<script setup lang="ts">
import { computed, onMounted, reactive, onBeforeUnmount, ref, watch } from "vue";
import iconLicense from "./shell/Pixelarticons-LICENSE.txt?raw";
import { usePanelView } from "../../composables/panel.ts";
import { useSettings } from "../card/settings/useSettings.ts";
import ActorAvatar from "../card/roster/ActorAvatar.vue";
import ActorAdd from "./actors/ActorAdd.vue";
import { useInfiltrationFlags } from "../../composables/useInfiltrationFlags.ts";
import ScopeSettings from "../card/settings/ScopeSettings.vue";
import Icon from "../card/components/Solar.vue";
import Shortcut from "./shell/Shortcut.vue";
import Pocket from "./apps/Pocket.vue";
import DeskWindow from "./shell/DeskWindow.vue";
import BootScreen from "./shell/BootScreen.vue";
import Sky from "./shell/Sky.vue";

import InfiltrationGate from "./actors/InfiltrationGate.vue";
import { useInfiltrationGate } from "./actors/useInfiltrationGate.ts";
import ActorWindow from "./actors/ActorWindow.vue";
import DreamClock from "./apps/DreamClock.vue";
import Speech from "./theatre/Speech.vue";
import Theatre from "./theatre/Theatre.vue";
import { useBroadcast } from "./theatre/broadcast.ts";
import { programs, useWindows } from "./shell/useWindows.ts";
const booting = ref(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
const view = usePanelView();
const { host, gm, names, busy, message, progress } = view;
const feed = useBroadcast(host, view.viewer);
const flagged = useInfiltrationFlags(view, "dream");
const settings = useSettings(view, false);
const { editing, draft, saving, dirty, roster, changedNames } = settings;
const stage = ref<HTMLElement>();
const area = reactive({ w: 0, h: 0 });
const observer = new ResizeObserver(([{ contentRect }]) => {
    area.w = contentRect.width;
    area.h = contentRect.height;
});
onMounted(() => observer.observe(stage.value!));
onBeforeUnmount(() => observer.disconnect());
const {
    locked,
    restoring,
    savingLayout,
    toggleLock,
    windows,
    order,
    top,
    actors,
    open,
    front,
    remove,
    openActor,
    desktop,
} = useWindows(view);
const { target, confirmed, enter } = useInfiltrationGate(view, flagged, openActor);
const shortcuts = computed(() => programs.filter((p) => p.app !== "control" || gm.value));
async function launch(program: (typeof programs)[number]) {
    if (program.app === "control" && !editing.value) {
        if (busy.value || saving.value) return;
        await settings.toggle();
        if (!editing.value) return;
    }
    open({ ...program });
}
// DK 的设置入口常驻任务栏，点击时才读取名单和创建草稿。
const control = programs.find((p) => p.app === "control")!;
const tasks = computed(() => {
    const items = windows.value;
    if (!gm.value || items.some((item) => item.app === "control")) return items;
    const index = items.findIndex((item) => item.app === "folder");
    const at = index < 0 ? items.length : index;
    return [...items.slice(0, at), null, ...items.slice(at)];
});
const confirmClose = ref<HTMLDialogElement>();
const time = ref(new Date());
const timer = window.setInterval(() => (time.value = new Date()), 10000);
onBeforeUnmount(() => clearInterval(timer));
window.EI.loadFont?.("WenQuanYi_Bitmap_Song_16px")
    .catch(() => window.EI.loadFont("WenQuanYi_Bitmap_Song_13px"))
    .then((font) => document.documentElement.style.setProperty("--pixel", font))
    .catch(() => {
        /* 离线使用系统字体 */
    });
watch(message, (text) => {
    if (text) host.toast(text);
});
watch(editing, (open) => {
    if (!open) {
        const item = windows.value.find((w) => w.app === "control");
        if (item) remove(item);
        confirmClose.value?.close();
    }
});
function closeControl() {
    if (saving.value) return;
    if (dirty.value) {
        confirmClose.value?.showModal();
        return;
    }
    settings.close();
}
</script>
<template>
    <BootScreen v-if="booting" @done="booting = false" />
    <main class="desktop" :inert="booting || restoring">
        <Sky :pointer="progress.dreamPointer" />
        <InfiltrationGate v-if="!booting" :actor="target" :entered="!!confirmed" @confirm="enter" />
        <div id="layers" style="display: contents"></div>
        <nav aria-label="桌面应用">
            <button v-for="p in shortcuts" :key="p.app" :class="p.app" @click="launch(p)">
                <Shortcut :app="p.app" /><span>{{ p.title }}</span>
            </button>
        </nav>
        <div ref="stage" class="windows">
            <DeskWindow
                v-for="item in windows"
                :key="item.app + ':' + (item.actor ?? '')"
                v-show="!item.hidden"
                :app="item.app"
                :title="item.app === 'control' && dirty ? '设置 *' : item.title"
                :area="area"
                :index="item.index"
                :locked="locked"
                :layout="item.layout"
                :layer="order.indexOf(item) + 1"
                @front="front(item)"
                @hide="item.hidden = true"
                @close="item.app === 'control' ? closeControl() : remove(item)"
            >
                <template #icon><Icon :icon="item.icon" /></template>
                <template v-if="item.app === 'folder'">
                    <div class="address">
                        地址
                        <div><Icon icon="monitor" /> C:&#92;梦境&#92;角色</div>
                    </div>
                    <div class="faces directory">
                        <ActorAvatar
                            v-for="actor in names"
                            :key="actor"
                            :actor="actor"
                            :flagged="flagged(actor)"
                            :focus="top?.actor"
                            @select="openActor(actor)"
                        />
                        <p v-if="!names.length">{{ gm ? "请在设置中添加角色" : "暂无可见角色" }}</p>
                    </div>
                    <footer>
                        <span>{{ names.length }} 个角色</span><span>单击打开角色</span>
                    </footer>
                </template>
                <ActorWindow
                    v-else-if="item.actor"
                    :actor="item.actor"
                    :infiltrating="confirmed === item.actor"
                    :live="actors.indexOf(item) < 4"
                />
                <DreamClock v-else-if="item.app === 'clock'" />
                <Pocket v-else-if="item.app === 'pet'" />
                <Speech v-else-if="item.app === 'speech'" :feed="feed" />
                <Theatre
                    v-else-if="item.app === 'stage' || item.app === 'portrait'"
                    :feed="feed"
                    :hidden="item.hidden"
                    :portrait-only="item.app === 'portrait'"
                />
                <template v-else-if="draft && editing">
                    <div class="faces roster">
                        <ActorAvatar
                            v-for="actor in roster"
                            :key="actor"
                            :actor="actor"
                            :focus="draft.actor"
                            admin
                            :saving="saving"
                            :changed="changedNames.includes(actor)"
                            @select="draft.actor = actor"
                            @remove="settings.setRoster(roster.filter((n) => n !== actor))"
                        />
                        <ActorAdd :settings="settings" />
                    </div>
                    <ScopeSettings :settings="settings" />
                </template>
            </DeskWindow>
        </div>
        <div class="task">
            <button title="显示桌面 / 恢复窗口" @click="desktop">
                <Icon icon="monitor" /><b>桌面</b>
            </button>
            <div class="tasks">
                <template
                    v-for="item in tasks"
                    :key="item ? item.app + ':' + (item.actor ?? '') : 'settings'"
                >
                    <button v-if="!item" :title="control.title" @click="launch(control)">
                        <Icon :icon="control.icon" /><span>{{ control.title }}</span>
                    </button>
                    <button
                        v-else
                        :aria-pressed="locked ? !item.hidden : top === item"
                        :title="item.title"
                        @click="
                            (locked ? !item.hidden : top === item)
                                ? (item.hidden = true)
                                : front(item)
                        "
                    >
                        <Icon :icon="item.icon" /><span
                            >{{ item.actor || item.title
                            }}{{ item.app === "control" && dirty ? " *" : "" }}</span
                        >
                    </button>
                </template>
            </div>
            <button
                class="layout-lock"
                :disabled="savingLayout || restoring || !view.viewer.value"
                :aria-pressed="locked"
                :title="locked ? '解锁并调整布局' : '锁定并保存布局'"
                @click="toggleLock"
            >
                <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    shape-rendering="crispEdges"
                    aria-hidden="true"
                >
                    <path v-if="locked" d="M5 9V4h2V2h6v2h2v5h-2V4H7v5z" />
                    <path v-else d="M5 9V4h2V2h6v2h2v2h-2V4H7v5z" />
                    <path fill-rule="evenodd" d="M3 8h14v10H3zM9 11h2v4H9z" />
                </svg>
            </button>
            <time><Icon icon="clock" />{{ time.toTimeString().slice(0, 5) }}</time>
        </div>
        <dialog ref="confirmClose" class="win confirm" aria-label="关闭控制面板">
            <div class="bar">控制面板</div>
            <p>关闭前保存更改吗？</p>
            <div>
                <button
                    @click="
                        confirmClose?.close();
                        settings.save();
                    "
                >
                    保存
                </button>
                <button
                    @click="
                        confirmClose?.close();
                        settings.close();
                    "
                >
                    不保存
                </button>
                <button @click="confirmClose?.close()">取消</button>
            </div>
        </dialog>
        <div hidden>{{ iconLicense }}</div>
    </main>
</template>
<style src="../card/card.css"></style>
<style src="./shell/desktop.css"></style>
<style src="./actors/actors.css"></style>
<style src="./actors/settings.css"></style>
