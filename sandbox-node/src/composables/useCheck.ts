import messages from '../resources/messages.json' with { type: 'json' };
import { computed, ref, watch } from 'vue';
import { moodAction } from '../domain/mood.ts';
import type { Session } from './useSession.ts';
export function useCheck({ panel, card, name, gm, busy, message, canAct, run }: Session) {
    const selected = ref<string[]>([]);
    watch([card, name], () => {
        selected.value = panel.actor() === name.value ? panel.selection : [];
    });
    const action = computed(() => moodAction(card.value, selected.value));
    const actionLabel = computed(() => {
        if (!action.value) return messages.invalidSelection;
        if (action.value.wind) return messages.wind;
        return selected.value.length
            ? gm.value
                ? messages.rollFor
                : messages.check
            : messages.pushThrough;
    });

    function local(action: () => void, success = '') {
        if (busy.value || !canAct.value) return;
        message.value = '';
        try {
            action();
            selected.value = panel.selection;
            message.value = success;
        } catch (e) {
            message.value = e instanceof Error ? e.message : String(e);
        }
    }
    return {
        selected,
        action,
        actionLabel,
        clearSelection: () => local(panel.clearSelection),
        toggleMood: (alias: string) => local(() => panel.toggleMood(alias)),
        actOnSelection: (modifier = 0) =>
            local(() => {
                if (card.value) panel.actOnSelection(card.value, modifier);
            }, actionLabel.value + messages.commandSent),
        dry: () => run(() => panel.autoDry(name.value), messages.dryingDone),
    };
}
