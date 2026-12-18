import { ref, watch } from 'vue';
import type { PanelView } from '../../../composables/panel.ts';
export function useInfiltrationFlags({ host, names, card, name, needsInfiltration }: PanelView) {
    const flagged = ref(new Set<string>());
    function infiltrating(n: string) {
        return card.value?.name === n ? card.value.infiltrationDue : flagged.value.has(n);
    }
    // Keep EI subscriptions for the focused card. Only sample other visible characters.
    watch(
        [() => JSON.stringify(names.value), name],
        (_, __, cleanup) => {
            let stopped = false,
                timer: number | null = null;
            async function scan() {
                const next = new Set<string>();
                for (const n of names.value) {
                    if (stopped || host.visible === false) break;
                    if (n === name.value) continue;
                    try {
                        if (await needsInfiltration(n)) next.add(n);
                    } catch {
                        /* A removed or unreadable card should not block the roster. */
                    }
                }
                if (stopped) return;
                if (host.visible !== false) flagged.value = next;
                timer = setTimeout(scan, 6000);
            }
            const off = host.onVisible((show) => {
                if (show && timer) {
                    clearTimeout(timer ?? undefined);
                    timer = null;
                    scan();
                }
            });
            cleanup(() => {
                stopped = true;
                clearTimeout(timer ?? undefined);
                off?.();
            });
            scan();
        },
        { immediate: true },
    );
    return infiltrating;
}
