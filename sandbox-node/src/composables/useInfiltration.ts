import messages from '../resources/messages.json' with { type: 'json' };
import { reactive, ref, watch } from 'vue';
import type { Session } from './useSession.ts';
type Draft = { chosen: string[]; text: string };
export function useInfiltration({ panel, card, viewer, name, run }: Session) {
    const drafts = new Map<string, Draft>();
    const draft = ref<Draft>({ chosen: [], text: '' });
    const retryNeeded = ref(false);
    watch(viewer, () => drafts.clear(), { flush: 'sync' });
    watch([card, name], () => {
        const current = card.value;
        retryNeeded.value = panel.needsFragmentRetry(name.value);
        if (!current || current.name !== name.value) return;
        if (!current.infiltrationDue) {
            drafts.delete(current.name);
            draft.value = { chosen: [], text: '' };
            return;
        }
        const pending = drafts.get(current.name) ?? reactive<Draft>({ chosen: [], text: '' });
        pending.chosen = pending.chosen.filter((alias) => current.wet.includes(alias));
        drafts.set(current.name, pending);
        draft.value = pending;
    });
    function submitDream(retry = false) {
        const target = name.value;
        const { chosen, text } = draft.value;
        return run(async () => {
            if (retry) await panel.retryInfiltration(target);
            else await panel.settleInfiltration(target, [...chosen], text);
            drafts.delete(target);
            if (panel.actor() === target) panel.clearSelection();
        }, messages.dreamSettled);
    }
    return {
        dreamDraft: draft,
        retryNeeded,
        submitDream: () => submitDream(),
        retryDream: () => submitDream(true),
    };
}
