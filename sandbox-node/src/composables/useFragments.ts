import messages from '../resources/messages.json' with { type: 'json' };
import { ref, watch } from 'vue';
import type { Fragment } from '../types/models.ts';
import type { Session } from './useSession.ts';
export function useFragments({ panel, card, name, run, viewer }: Session) {
    const fragment = ref(''),
        canUndoDelete = ref(false);
    watch([name, viewer], () => {
        fragment.value = '';
    });
    watch([name, card], () => {
        canUndoDelete.value = panel.canUndoDelete(name.value);
    });
    return {
        fragment,
        canUndoDelete,
        recordFragment: () =>
            run(async () => {
                const target = name.value;
                await panel.saveFragment(target, { description: fragment.value });
                if (name.value === target) fragment.value = '';
            }, messages.fragmentRecorded),
        updateFragment: (record: Fragment & { original: string }) =>
            run(() => panel.saveFragment(name.value, record)),
        removeFragment: (item: Fragment) => run(() => panel.removeFragment(name.value, item)),
        undoDelete: () => run(() => panel.undoDelete(name.value)),
    };
}
