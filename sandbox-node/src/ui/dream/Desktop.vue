<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import '@fontsource/silkscreen/latin-400.css';
import fontLicense from '@fontsource/silkscreen/LICENSE?raw';
import iconLicense from './Pixelarticons-LICENSE.txt?raw';
import { usePanelView } from '../../composables/panel.ts';
import { useSettings } from '../card/settings/useSettings.ts';
import ActorList from '../card/roster/ActorList.vue';
import JournalPanel from '../card/journal/JournalPanel.vue';
import ScopeSettings from '../card/settings/ScopeSettings.vue';
import InfiltrationPanel from '../card/InfiltrationPanel.vue';
import MoodCheck from '../card/MoodCheck.vue';
import TopBar from '../card/TopBar.vue';
import Icon from '../card/components/Solar.vue';
import fields from '../../resources/fields.json' with { type: 'json' };
import Sky from './Sky.vue';
import labels from '../../resources/labels.json' with { type: 'json' };

const view = usePanelView();
const { name, message, host, canAct, retryNeeded, card } = view;
const settings = useSettings(view);
const { editing, sceneCard, focus } = settings;
const dreaming = computed(() => !editing.value && canAct.value && !!card.value?.infiltrationDue);
const files = ref(true);
const journal = ref(true);
const about = ref<HTMLDialogElement>();
const time = ref(new Date());
const timer = window.setInterval(() => (time.value = new Date()), 10000);
onBeforeUnmount(() => clearInterval(timer));
window.EI.loadFont?.('全小素')
    .then((font) => document.documentElement.style.setProperty('--pixel', font))
    .catch(() => {
        /* 离线使用系统字体 */
    });
watch(message, (text) => {
    if (text) host.toast(text);
});
watch([editing, dreaming, retryNeeded, name], () => {
    files.value = journal.value = true;
});
function desktop() {
    const show = !files.value && !journal.value;
    files.value = journal.value = show;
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
        <nav :aria-label="labels.actors"><ActorList :settings="settings" /></nav>
        <div class="windows">
            <section v-show="files" class="win explorer" :class="{ solo: !journal }">
                <div class="bar">
                    <Icon icon="folder" />心境资源管理器 <small>MOODS.EXE</small>
                    <button title="最小化心境" @click="files = false">_</button>
                    <button title="切换手记窗口" @click="journal = !journal">□</button>
                </div>
                <div class="address">
                    地址
                    <div>
                        <Icon icon="monitor" /> C:&#92;梦境&#92;{{ focus }}&#92;{{
                            dreaming ? '渗透' : '心境'
                        }}
                    </div>
                </div>
                <MoodCheck
                    v-if="sceneCard"
                    :key="focus"
                    :snapshot="sceneCard"
                    :editing="editing"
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
                    {{ focus ? labels.loading : editing ? labels.addHint : labels.waitingActor }}
                </p>
                <footer>
                    <span
                        >{{
                            dreaming ? sceneCard?.wet.length : sceneCard?.moods.length || 0
                        }}
                        个对象</span
                    ><span>☀ 亮面　☾ 暗面</span>
                </footer>
            </section>
            <section v-show="journal" class="win diary" :class="{ solo: !files }">
                <div class="bar">
                    <Icon icon="book" />{{ editing ? '控制面板' : dreaming ? '渗透' : '梦境手记' }}
                    <small>LOG.TXT</small>
                    <button title="最小化手记" @click="journal = false">_</button>
                    <button title="切换心境窗口" @click="files = !files">□</button>
                </div>
                <ScopeSettings v-if="editing" :settings="settings" />
                <InfiltrationPanel v-else-if="dreaming || (canAct && retryNeeded)" />
                <JournalPanel v-else :key="name" />
            </section>
        </div>
        <div class="task">
            <button title="显示桌面 / 恢复窗口" @click="desktop">
                <Icon icon="monitor" /><b>桌面</b>
            </button>
            <button :aria-pressed="files" @click="files = !files" title="心境">
                <Icon icon="folder" /><span>心境</span>
            </button>
            <button :aria-pressed="journal" @click="journal = !journal" title="手记">
                <Icon icon="book" /><span>手记</span>
            </button>
            <TopBar :settings="settings" />
            <time><Icon icon="clock" />{{ time.toTimeString().slice(0, 5) }}</time>
        </div>
        <dialog ref="about" class="win">
            <div class="bar">DREAM 98<button @click="about?.close()" title="关闭">×</button></div>
            <p>潮汐之下 · 梦境 98</p>
            <pre>{{ fontLicense + '\n' + iconLicense }}</pre>
        </dialog>
    </main>
</template>
<style src="../card/card.css"></style>
<style src="./desktop.css"></style>
