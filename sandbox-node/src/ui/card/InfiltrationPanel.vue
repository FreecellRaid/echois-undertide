<script setup>
import { usePanelView } from '../../panelView.js';
const {
    gm,
    event,
    card,
    canAct,
    wet,
    busy,
    story,
    pointerStep,
    startInfiltration,
    finishInfiltration,
    cancelInfiltration,
} = usePanelView();
</script>
<template>
    <section class="infiltration">
        <h2>渗透</h2>
        <div class="scroll">
            <template v-if="event">
                <p>{{ event.name }} · {{ event.phase }} · {{ event.aliases.join('、') }}</p>
                <template v-if="gm">
                    <label v-if="event.phase === '叙事中'">
                        怪诞描述
                        <input v-model="story" />
                    </label>
                    <label v-if="event.phase === '叙事中'">
                        指针调整
                        <input type="number" v-model.number="pointerStep" />
                    </label>
                    <button
                        :disabled="busy || (event.phase === '叙事中' && !story.trim())"
                        @click="finishInfiltration()"
                    >
                        {{ event.phase === '结算中' ? '继续结算' : '确认沉底并记录碎片' }}
                    </button>
                    <button :disabled="busy" @click="cancelInfiltration()">结束流程</button>
                </template>
            </template>
            <template v-else>
                <p>
                    计入渗透的湿格 {{ card.wet.length }} / 3
                    <strong v-if="card.request">· 已提请 DK 处理</strong>
                </p>
                <template v-if="card.infiltrationDue && canAct">
                    <fieldset>
                        <legend>选择三个湿格</legend>
                        <label v-for="a in card.wet" :key="a">
                            <input
                                type="checkbox"
                                :value="a"
                                v-model="wet"
                                :disabled="busy || (wet.length >= 3 && !wet.includes(a))"
                            />
                            {{ a }}
                        </label>
                    </fieldset>
                    <button :disabled="busy || wet.length !== 3" @click="startInfiltration()">
                        {{ gm ? '开始渗透' : '提请渗透' }}
                    </button>
                </template>
            </template>
        </div>
    </section>
</template>

<style scoped>
.card-layout .infiltration {
    grid-area: infiltration;
}
.card-layout .infiltration .scroll > label {
    margin-bottom: 4px;
}
.card-layout .infiltration input:not([type]) {
    flex: 1;
}

.sheet label {
    display: flex;
    align-items: center;
    gap: 6px;
}
.sheet label input:not([type='checkbox']) {
    margin-left: auto;
}
</style>
