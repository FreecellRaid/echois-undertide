<script setup lang="ts">
import { computed, onMounted, reactive, onBeforeUnmount, ref, watch } from "vue";
import "@fontsource/silkscreen/latin-400.css";
import fontLicense from "@fontsource/silkscreen/LICENSE?raw";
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
import Sky from "./shell/Sky.vue";

import ActorWindow from "./actors/ActorWindow.vue";
import DreamClock from "./apps/DreamClock.vue";
import Theatre from "./theatre/Theatre.vue";
import { useBroadcast } from "./theatre/broadcast.ts";
import { programs, useWindows } from "./shell/useWindows.ts";
const view = usePanelView();
const { host, gm, names, busy, message } = view;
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
const { windows, order, top, actors, open, front, remove, openActor, desktop } = useWindows(view);
const shortcuts = computed(() => programs.filter((p) => p.app !== "control" || gm.value));
async function launch(program: (typeof programs)[number]) {
    if (program.app === "control" && !editing.value) {
        if (busy.value || saving.value) return;
        await settings.toggle();
        if (!editing.value) return;
    }
    open({ ...program });
}
const confirmClose = ref<HTMLDialogElement>();
const about = ref<HTMLDialogElement>();
const time = ref(new Date());
const timer = window.setInterval(() => (time.value = new Date()), 10000);
onBeforeUnmount(() => clearInterval(timer));
window.EI.loadFont?.("全小素")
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
    <main class="desktop">
        <Sky />
        <div id="layers" style="display: contents"></div>
        <div class="brand">
            <button @click="about?.showModal()" title="关于梦境 98">
                <Icon icon="moon" /> DREAM<span>98</span>
            </button>
            <small>潮汐之下</small>
        </div>
        <nav aria-label="桌面应用">
            <button v-for="p in shortcuts" :key="p.app" :class="p.app" @click="launch(p)">
                <Shortcut :app="p.app" :icon="p.icon" /><span>{{ p.title }}</span>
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
                :index="actors.indexOf(item)"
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
                    :live="actors.indexOf(item) < 4"
                />
                <DreamClock v-else-if="item.app === 'clock'" />
                <Pocket v-else-if="item.app === 'pet'" />
                <Theatre
                    v-else-if="item.app === 'stage' || item.app === 'portrait'"
                    :feed="feed"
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
                <button
                    v-for="item in windows"
                    :key="item.app + ':' + (item.actor ?? '')"
                    :aria-pressed="top === item"
                    :title="item.title"
                    @click="top === item ? (item.hidden = true) : front(item)"
                >
                    <Icon :icon="item.icon" /><span
                        >{{ item.actor || item.title
                        }}{{ item.app === "control" && dirty ? " *" : "" }}</span
                    >
                </button>
            </div>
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
        <dialog ref="about" class="win">
            <div class="bar">DREAM 98<button @click="about?.close()" title="关闭">×</button></div>
            <p>潮汐之下 · 梦境 98</p>
            <pre>{{ fontLicense + "\n" + iconLicense }}</pre>
        </dialog>
    </main>
</template>
<style src="../card/card.css"></style>
<style src="./shell/desktop.css"></style>
<style src="./actors/actors.css"></style>
<style src="./actors/settings.css"></style>
