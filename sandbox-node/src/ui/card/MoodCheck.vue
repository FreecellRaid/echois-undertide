<script setup>
import DryingActions from './DryingActions.vue';
import { usePanelView } from '../../panelView.js';
const { gm, name, card, busy, selected, canAct, toggleMood, roll } = usePanelView();
</script>
<template>
    <section class="check">
        <h2>
            心境检定
            <small>{{ name }}</small>
        </h2>
        <div class="scroll">
            <div
                v-for="[region, title] in [
                    ['pool', '潮汐池'],
                    ['growth', '成长圈'],
                ]"
                :key="region"
            >
                <h3 v-if="card.moods.some((m) => m.区域 === region)">{{ title }}</h3>
                <div class="grid">
                    <button
                        v-for="m in card.moods.filter((m) => m.区域 === region)"
                        :key="m.别名"
                        class="mood"
                        :disabled="busy || (m.state === 2 && !selected.includes(m.别名)) || !canAct"
                        :aria-pressed="selected.includes(m.别名)"
                        @click="toggleMood(m.别名)"
                    >
                        <b>{{ m.别名 }}</b>
                        <small v-if="selected.includes(m.别名)">
                            〔{{ selected.indexOf(m.别名) + 1 }}〕
                        </small>
                        <small>{{ ['正常', '湿格', '沉底'][m.state] }}</small>
                        <span>{{ m.原句 }}</span>
                    </button>
                </div>
            </div>
        </div>
        <div class="check-actions" v-if="canAct">
            <button
                class="primary"
                :disabled="
                    busy || selected.some((a) => !card.moods.some((m) => m.别名 === a && !m.state))
                "
                @click="roll()"
            >
                {{ gm ? '代骰' : '检定' }} ·
                {{ selected.length ? selected.join('、') : '硬撑' }}
            </button>
            <DryingActions :key="name" />
        </div>
    </section>
</template>
<style scoped>
.check-actions {
    display: flex;
    gap: 6px;
    align-items: center;
}
.check-actions .primary {
    flex: 1;
    min-width: 0;
}
.check {
    grid-area: check;
}
.grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(135px, 100%), 1fr));
    gap: 5px;
}
.mood {
    text-align: left;
}
.mood span {
    display: block;
    font-size: 13px;
}
.mood small {
    float: right;
}
.mood[aria-pressed='true'],
.primary {
    background: var(--gold);
    color: #272215;
}
.primary {
    align-self: flex-start;
    max-width: 100%;
    overflow-wrap: anywhere;
}
h2 small {
    font: 13px system-ui;
}
</style>
