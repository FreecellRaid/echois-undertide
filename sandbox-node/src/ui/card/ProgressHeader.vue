<script setup>
import { usePanelView } from '../../panelView.js';
const { gm, progress, busy, changeProgress } = usePanelView();
</script>
<template>
    <header>
        <div>
            <small>潮汐之下</small>
            <h1>{{ gm ? '守梦人手记' : '游离者手记' }}</h1>
        </div>
        <div class="progress">
            <label v-for="key in ['dreamDepth', 'dreamPointer']" :key="key">
                {{ key === 'dreamDepth' ? '梦境深度' : '梦的指针' }}
                <input
                    v-if="gm"
                    type="number"
                    min="0"
                    step="1"
                    :value="progress[key]"
                    :disabled="busy"
                    @change="changeProgress(key, $event.target.valueAsNumber)"
                />
                <strong v-else>{{ progress[key] ?? '—' }}</strong>
            </label>
        </div>
    </header>
</template>

<style scoped>
header {
    grid-area: header;
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 2px solid var(--ink);
    gap: 8px;
    padding-bottom: 6px;
}
h1 {
    font-size: clamp(20px, 2.5vw, 32px);
}
.progress {
    display: flex;
    align-items: center;
    gap: 14px;
}
</style>
