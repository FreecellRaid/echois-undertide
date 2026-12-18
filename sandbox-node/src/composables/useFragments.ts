import messages from '../resources/messages.json' with { type: 'json' };
import { computed, ref, watch } from 'vue';
import type { Fragment } from '../types/models.ts';
import type { Session } from './useSession.ts';

export function useFragments({ panel, card, name, run, viewer, canAct }: Session) {
    const draft = ref('');
    const editing = ref<(Fragment & { original: string }) | null>(null);
    const canUndoDelete = ref(false);
    const fragment = computed({
        get: () => editing.value?.description ?? draft.value,
        set(text: string) {
            if (editing.value) editing.value.description = text;
            else draft.value = text;
        },
    });
    watch([name, viewer], () => {
        draft.value = '';
        editing.value = null;
    });
    watch([name, card, canAct], () => {
        canUndoDelete.value = panel.canUndoDelete(name.value);
        const item = editing.value;
        if (
            item &&
            (!canAct.value || card.value?.fragments[item.index]?.description !== item.original)
        )
            editing.value = null;
    });
    return {
        fragment,
        editing,
        canUndoDelete,
        editFragment(item: Fragment) {
            if (canAct.value) editing.value = { ...item, original: item.description };
        },
        submitFragment() {
            const item = editing.value;
            const target = name.value;
            return run(
                async () => {
                    await panel.saveFragment(target, item ?? { description: draft.value });
                    if (name.value !== target) return;
                    if (item) editing.value = null;
                    else draft.value = '';
                },
                item ? '' : messages.fragmentRecorded,
            );
        },
        removeFragment: (item: Fragment) => run(() => panel.removeFragment(name.value, item)),
        undoDelete: () => run(() => panel.undoDelete(name.value)),
    };
}
