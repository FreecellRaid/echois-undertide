import { ref, onBeforeUnmount, onMounted } from 'vue';
import { waterConfig } from './config.ts';
export function fitViewport(width: number, height: number) {
    const pageHeight = Math.max(900, Math.min(1200, (1600 * height) / Math.max(1, width)));
    return { height: pageHeight, scale: Math.min(width / 1600, height / pageHeight) };
}

export function useViewport(host: EIApi) {
    const viewport = ref(fitViewport(innerWidth, innerHeight));
    function fit() {
        viewport.value = fitViewport(innerWidth, innerHeight);
    }
    const root = document.documentElement;
    root.style.setProperty('--light-paper', waterConfig.paper);
    root.style.setProperty('--dark-paper', waterConfig.darkPaper);
    // EI exposes a live theme getter without a change event.
    function syncTheme() {
        const theme = host.theme === 'dark' ? 'dark' : 'light';
        if (root.dataset.theme !== theme) root.dataset.theme = theme;
    }
    syncTheme();
    const themeTimer = setInterval(syncTheme, 500);
    onBeforeUnmount(() => clearInterval(themeTimer));
    onMounted(() => window.addEventListener('resize', fit));
    onBeforeUnmount(() => window.removeEventListener('resize', fit));
    return viewport;
}
