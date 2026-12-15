<script setup>
import { usePanelView } from '../../panelView.js';
const { card, canAct, busy, wet, story, submitDream, retryNeeded, retryDream } = usePanelView();
</script>
<template>
    <section class="infiltration">
        <h2>渗透</h2>
        <div class="scroll">
            <p>计入渗透的湿格 {{ card.wet.length }} / 3</p>
            <button v-if="retryNeeded && canAct" :disabled="busy" @click="retryDream()">
                心境已沉底，补记碎片和指针
            </button>
            <template v-else-if="card.infiltrationDue && canAct">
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
                <label>
                    怪诞碎片
                    <input v-model="story" :disabled="busy" />
                </label>
                <button
                    :disabled="busy || wet.length !== 3 || !story.trim()"
                    @click="submitDream(wet, story)"
                >
                    结算渗透
                </button>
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
