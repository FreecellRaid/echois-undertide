import { computed, ref, watch } from "vue";
import type { PanelView } from "../../../composables/panel.ts";

export function useInfiltrationGate(
    { names, viewer, panel, busy }: Pick<PanelView, "names" | "viewer" | "panel" | "busy">,
    flagged: (actor: string) => boolean,
    openActor: (actor: string) => void,
) {
    const confirmed = ref("");
    const target = computed(() => {
        const active = confirmed.value;
        // 写入完成但回执丢失时，保留原窗口的核对入口。
        const pending = names.value.filter(
            (n) => flagged(n) || (n === active && (busy.value || panel.needsFragmentRetry(n))),
        );
        if (pending.includes(viewer.value)) return viewer.value;
        return pending.includes(active) ? active : (pending[0] ?? "");
    });
    watch(
        [target, viewer],
        () => {
            confirmed.value = "";
        },
        { flush: "sync" },
    );
    function enter() {
        if (!target.value) return;
        openActor(target.value);
        confirmed.value = target.value;
    }
    return { target, confirmed, enter };
}
