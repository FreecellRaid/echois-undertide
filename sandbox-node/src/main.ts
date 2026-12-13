import { createApp } from 'vue';
import App from './App.vue';

import { createPanel } from './panel.mjs';

declare global {
    interface Window {
        undertidePanel: ReturnType<typeof createPanel>;
    }
}

async function start() {
    if (import.meta.env.DEV && !window.EI) {
        const { installMock } = await import('../dev/mock');
        installMock();
    }
    window.undertidePanel = createPanel(EI);
    const panel = await window.undertidePanel;
    createApp(App, { panel }).mount('#app');
}

void start().catch((error) => {
    const root = document.querySelector('#app');
    if (root) root.textContent = '面板初始化失败，请重新打开节点重试。' + String(error);
});
