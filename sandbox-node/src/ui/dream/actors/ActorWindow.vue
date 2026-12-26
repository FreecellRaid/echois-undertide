<script setup lang="ts">
import { computed } from "vue";
import JournalPanel from "../../card/journal/JournalPanel.vue";
import InfiltrationPanel from "../../card/InfiltrationPanel.vue";
import MoodCheck from "../../card/MoodCheck.vue";
import Icon from "../../card/components/Solar.vue";
import fields from "../../../resources/fields.json" with { type: "json" };
import labels from "../../../resources/labels.json" with { type: "json" };
import { useActorWindow } from "./useActorWindow.ts";
const props = defineProps<{ actor: string; live: boolean }>();
const { card, canAct, name, retryNeeded, error } = useActorWindow(props.actor, () => props.live);
const dreaming = computed(() => canAct.value && card.value?.infiltrationDue === true);
</script>
<template>
    <div class="sheet">
        <div class="explorer">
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
                {{ error || labels.loading }}
            </p>
            <footer>
                <span>{{ dreaming ? card?.wet.length : card?.moods.length || 0 }} 个对象</span
                ><span>☀ 亮面　☾ 暗面</span>
            </footer>
        </div>
        <div class="diary">
            <InfiltrationPanel v-if="dreaming || (canAct && retryNeeded)" /><JournalPanel v-else />
        </div>
    </div>
</template>
<style scoped>
.sheet {
    display: grid;
    grid-template-columns: minmax(0, 1fr) clamp(255px, 32%, 380px);
    flex: 1;
    min-height: 0;
}
.explorer,
.diary {
    display: flex;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
}
.diary {
    border-left: 2px groove white;
}
</style>
