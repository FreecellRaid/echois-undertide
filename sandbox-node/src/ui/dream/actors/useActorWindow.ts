import { computed, onScopeDispose, ref, watch } from "vue";
import { moodFields } from "@undertide/core";
import { fragmentKey, path } from "../../../platform/storage.ts";
import { composeView, provideWindowView, usePanelView } from "../../../composables/panel.ts";
import type { Card } from "../../../types/models.ts";

export function useActorWindow(actor: string, live: () => boolean) {
    const root = usePanelView();
    const { host, gm, viewer, names } = root;
    const name = ref(actor);
    const card = ref<Card | null>(null);
    const canAct = computed(
        () => names.value.includes(actor) && (gm.value || actor === viewer.value),
    );
    const bound = root.panel.bindChecks(actor);
    const panel = {
        ...root.panel,
        actor: () => (canAct.value ? actor : ""),
        get selection() {
            return canAct.value ? bound.checks.selection : [];
        },
        toggleMood: bound.checks.toggleMood,
        clearSelection: bound.checks.clearSelection,
        actOnSelection: bound.checks.actOnSelection,
        autoDry: bound.checks.autoDry,
    };
    let revision = 0;
    const error = ref("");
    async function reload() {
        const version = ++revision;
        try {
            const next = await panel.character(actor);
            if (version === revision) {
                card.value = next;
                error.value = "";
            }
        } catch (e) {
            if (version === revision) {
                card.value = null;
                error.value = String(e);
            }
        }
    }
    watch(
        [live, () => (root.name.value === actor ? root.card.value : undefined), root.name],
        (_, __, cleanup) => {
            if (root.name.value === actor) {
                card.value = root.card.value?.name === actor ? root.card.value : null;
                ++revision;
                return;
            }
            let pending: ReturnType<typeof setTimeout> | undefined;
            let timer: ReturnType<typeof setInterval> | undefined;
            const off: (() => void)[] = [];
            const schedule = () => {
                clearTimeout(pending);
                pending = setTimeout(reload, 16);
            };
            if (live()) {
                try {
                    for (const key of [moodFields.moods, moodFields.exemptions, fragmentKey])
                        off.push(host.subscribe(path(actor, key), schedule));
                } catch {
                    off.splice(0).forEach((stop) => stop());
                }
            }
            if (!off.length) timer = setInterval(reload, 6000);
            cleanup(() => {
                ++revision;
                clearInterval(timer);
                clearTimeout(pending);
                off.forEach((stop) => stop());
            });
            void reload();
        },
        { immediate: true },
    );
    onScopeDispose(() => {
        ++revision;
        bound.dispose();
    });
    const view = composeView({
        ...root,
        panel,
        name,
        card,
        canAct,
        run: async (action, success) => {
            await root.run(action, success);
            if (root.name.value !== actor) await reload();
        },
    });
    provideWindowView(view);
    return { ...view, error, reload };
}
