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
    await window.undertidePanel;
    createApp(App).mount('#app');
}

void start();
