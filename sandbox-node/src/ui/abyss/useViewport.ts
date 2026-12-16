import { ref, onBeforeUnmount, onMounted } from 'vue';
import { waterConfig } from './config.ts';
export function useViewport(host: EIApi) {
    const scale = ref(1);
    function fit() {
        scale.value = Math.min(innerWidth / 1600, innerHeight / 900);
    }
    fit();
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
    return scale;
}
