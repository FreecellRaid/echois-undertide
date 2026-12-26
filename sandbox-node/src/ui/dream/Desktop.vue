<script setup lang="ts">
import { computed, onMounted, reactive, onBeforeUnmount, ref, watch } from "vue";
import "@fontsource/silkscreen/latin-400.css";
import fontLicense from "@fontsource/silkscreen/LICENSE?raw";
import iconLicense from "./Pixelarticons-LICENSE.txt?raw";
import { usePanelView } from "../../composables/panel.ts";
import { useSettings } from "../card/settings/useSettings.ts";
import ActorAvatar from "../card/roster/ActorAvatar.vue";
import ActorAdd from "../card/roster/ActorAdd.vue";
import { useInfiltrationFlags } from "../../composables/useInfiltrationFlags.ts";
import JournalPanel from "../card/journal/JournalPanel.vue";
import ScopeSettings from "../card/settings/ScopeSettings.vue";
import InfiltrationPanel from "../card/InfiltrationPanel.vue";
import MoodCheck from "../card/MoodCheck.vue";
import NumberInput from "../shared/NumberInput.vue";
import Icon from "../card/components/Solar.vue";
import fields from "../../resources/fields.json" with { type: "json" };
import Pocket from "./Pocket.vue";
import Signal from "./Signal.vue";
import DeskWindow from "./DeskWindow.vue";
import { apps, type App } from "./windows.ts";
import Sky from "./Sky.vue";
import labels from "../../resources/labels.json" with { type: "json" };

const view = usePanelView();
const { name, message, host, canAct, retryNeeded, card } = view;
const { gm, busy, progress, changeProgress, selectActor } = view;
const flagged = useInfiltrationFlags(view, "card");
const settings = useSettings(view, false);
const { editing, draft, saving, dirty, roster, changedNames } = settings;
const dreaming = computed(() => canAct.value && !!card.value?.infiltrationDue);
const stage = ref<HTMLElement>();
const area = reactive({ w: 0, h: 0 });
const observer = new ResizeObserver(([{ contentRect }]) => {
    area.w = contentRect.width;
    area.h = contentRect.height;
});
onMounted(() => observer.observe(stage.value!));
onBeforeUnmount(() => observer.disconnect());
const order = ref<App[]>(["control", "signal", "pet", "diary", "explorer"]);
const visible = reactive({ control: false, explorer: true, diary: true, pet: true, signal: true });
const names = { explorer: "心境", diary: "手记", pet: "小眠", signal: "波形" };
const icons = { explorer: "folder", diary: "book", pet: "stars", signal: "wind" };
function front(app: App) {
    if (order.value.at(-1) !== app) order.value = [...order.value.filter((a) => a !== app), app];
}
function toggle(app: App) {
    const above = order.value
        .slice()
        .reverse()
        .find((a) => visible[a]);
    if (visible[app] && above === app) visible[app] = false;
    else {
        visible[app] = true;
        front(app);
    }
}
function bindings(app: App) {
    return {
        app,
        area,
        layer: order.value.indexOf(app) + 1,
        onFront: () => front(app),
        onHide: () => (visible[app] = false),
    };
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
watch([dreaming, retryNeeded, name], () => {
    visible.explorer = visible.diary = true;
    front(dreaming.value || retryNeeded.value ? "diary" : "explorer");
});
async function control() {
    if (editing.value) return toggle("control");
    await settings.toggle();
    if (editing.value) {
        visible.control = true;
        front("control");
    }
}
watch(editing, (open) => {
    if (!open) {
        visible.control = false;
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
function openActor(actor: string) {
    if (name.value !== actor) selectActor(actor);
    visible.explorer = visible.diary = true;
    front("explorer");
}
let minimized: App[] = [];
function desktop() {
    const opened = order.value.filter((a) => visible[a]);
    if (opened.length) {
        minimized = opened;
        for (const app of opened) visible[app] = false;
    } else
        for (const app of minimized.length ? minimized : apps) {
            if (app !== "control" || editing.value) visible[app] = true;
        }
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
        <nav :aria-label="labels.actors">
            <div class="faces">
                <ActorAvatar
                    v-for="actor in view.names.value"
                    :key="actor"
                    :actor="actor"
                    :focus="name"
                    :flagged="flagged(actor)"
                    :busy="busy"
                    @select="openActor(actor)"
                />
            </div>
        </nav>
        <div ref="stage" class="windows">
            <DeskWindow
                v-show="visible.explorer"
                v-bind="bindings('explorer')"
                title="心境资源管理器"
            >
                <template #icon><Icon icon="folder" /></template
                ><template #file>MOODS.EXE</template>
                <div class="address">
                    地址
                    <div>
                        <Icon icon="monitor" /> C:&#92;梦境&#92;{{ name }}&#92;{{
                            dreaming ? "渗透" : "心境"
                        }}
                    </div>
                </div>
                <MoodCheck
                    v-if="card"
                    :key="name"
                    :snapshot="card"
                    :editing="false"
                    :dreaming="dreaming"
                    v-slot="{ mood }"
                >
                    <svg
                        class="file"
                        viewBox="0 0 28 23"
                        shape-rendering="crispEdges"
                        aria-hidden="true"
                    >
                        <path fill="#433678" d="M1 2h2V1h9v2h2v1h11v2h2v15H1z" />
                        <path fill="currentColor" d="M2 3h9v1h2v2h12v13H2z" />
                        <path fill="#fff" d="M2 7h23v2H3v10H2z" />
                        <path fill="#433678" opacity=".3" d="M3 18h23v2H3z" />
                        <path
                            v-if="mood.state === 2"
                            fill="#423871"
                            d="M13 10h2v4h3v1h-2v1h-1v1h-2v-1h-1v-1h-2v-1h3z"
                        />
                        <path
                            v-else-if="mood.state"
                            fill="#2564ab"
                            d="M13 10h2v2h1v1h1v3h-1v1h-4v-1h-1v-3h1v-1h1z"
                        />
                        <path
                            v-else-if="mood.aspect === fields.dark"
                            fill="#624ba8"
                            d="M12 10h2v1h-1v3h1v1h3v-1h1v2h-2v1h-4v-1h-1v-1h-1v-3h1v-1h1z"
                        />
                        <path
                            v-else
                            fill="#bd581e"
                            d="M13 10h2v2h2v3h-2v2h-2v-2h-2v-3h2zM10 10h1v1h-1zm7 0h1v1h-1zm0 6h1v1h-1zm-7 0h1v1h-1z"
                        />
                    </svg>
                </MoodCheck>
                <p v-else>
                    {{ name ? labels.loading : labels.waitingActor }}
                </p>
                <footer>
                    <span>{{ dreaming ? card?.wet.length : card?.moods.length || 0 }} 个对象</span
                    ><span>☀ 亮面　☾ 暗面</span>
                </footer>
            </DeskWindow>
            <DeskWindow
                v-show="visible.diary"
                v-bind="bindings('diary')"
                :title="dreaming ? '渗透' : '梦境手记'"
            >
                <template #icon><Icon icon="book" /></template><template #file>LOG.TXT</template>
                <InfiltrationPanel v-if="dreaming || (canAct && retryNeeded)" />
                <JournalPanel v-else :key="name" />
            </DeskWindow>
            <DeskWindow v-show="visible.pet" v-bind="bindings('pet')" title="小眠"
                ><template #icon><Icon icon="stars" /></template><template #file>PET.EXE</template
                ><Pocket
            /></DeskWindow>
            <DeskWindow v-show="visible.signal" v-bind="bindings('signal')" title="潮汐电波"
                ><template #icon><Icon icon="wind" /></template><Signal
            /></DeskWindow>
            <DeskWindow
                v-show="visible.control && editing"
                v-bind="bindings('control')"
                :title="dirty ? '控制面板 *' : '控制面板'"
                closable
                @close="closeControl"
            >
                <template #icon><Icon icon="settings" /></template>
                <template v-if="draft && editing">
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
            <button
                v-for="app in apps"
                :key="app"
                :aria-pressed="visible[app]"
                @click="toggle(app)"
                :title="names[app]"
            >
                <Icon :icon="icons[app]" /><span>{{ names[app] }}</span>
            </button>
            <button
                v-if="gm"
                class="toggle"
                :aria-pressed="visible.control"
                :disabled="busy || saving"
                title="设置"
                @click="control"
            >
                <Icon icon="settings" /><span>设置</span>{{ dirty ? "*" : "" }}
            </button>
            <div class="gauge" :title="labels.dreamPointer">
                <Icon icon="compass" /><span>{{ labels.dreamPointer }}</span>
                <NumberInput
                    v-if="gm"
                    id="dreamPointer"
                    :min="0"
                    :model-value="progress.dreamPointer"
                    :disabled="busy || saving"
                    @update:model-value="changeProgress('dreamPointer', $event)"
                />
                <b v-else>{{ progress.dreamPointer ?? "—" }}</b>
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
<style src="./desktop.css"></style>
