import { ref, watch, type Ref } from 'vue';
import type { PanelView } from './panel.ts';
import type { Scope } from '../types/models.ts';

type RosterDraft = {
    config: Scope;
    available: string[];
    pcs: string[];
    rendered: string[];
};

export function useActorPicker<T extends RosterDraft>(
    view: PanelView,
    draft: Readonly<Ref<T | null>>,
    original: () => T,
    extend?: (current: T, baseline: T) => void,
) {
    const adding = ref(false);
    const loading = ref(false);
    const rosterError = ref('');
    watch(
        draft,
        () => {
            adding.value = false;
        },
        { flush: 'sync' },
    );
    watch(
        adding,
        async (open, _, cleanup) => {
            const current = draft.value;
            if (!open || !current) return;
            let stale = false;
            cleanup(() => {
                stale = true;
                loading.value = false;
            });
            const active = () => !stale && draft.value === current && view.host.isGM;
            loading.value = true;
            rosterError.value = '';
            try {
                const { pcs, npcs } = await view.scopeSettings();
                if (!active()) return;
                const available = [...new Set([...pcs, ...npcs])];
                const baseline = original();
                // 撤回设置也应保留最新名单，不能用远端配置覆盖编辑中的草稿。
                const rendered = available.filter((n) => (baseline.config.room ?? pcs).includes(n));
                for (const target of [baseline, current])
                    Object.assign(target, { pcs, npcs, available, rendered });
                extend?.(current, baseline);
            } catch (e) {
                if (active()) rosterError.value = (e as Error).message;
            } finally {
                if (!stale) loading.value = false;
            }
        },
        { flush: 'sync' },
    );
    return { adding, loading, rosterError };
}
