import messages from '../resources/messages.json' with { type: 'json' };
import labels from '../resources/labels.json' with { type: 'json' };
import { computed, ref, watch } from 'vue';
import { moodAction } from '../domain/mood.ts';
import type { Session } from './useSession.ts';
export function useCheck({ panel, card, name, gm, busy, message, canAct, run }: Session) {
    const selected = ref<string[]>([]);
    const modifier = ref(0);
    const action = computed(() => moodAction(card.value, selected.value));
    function syncSelection() {
        const draft = panel.selection;
        selected.value = panel.actor() === name.value ? draft : [];
        // PL 暂时查看他人时隐藏本人的选择，不清空本人的修正。
        if (!draft.length || action.value?.wind) modifier.value = 0;
    }
    watch([card, name], syncSelection);
    function canPick(alias: string) {
        // 即使订阅刷新后原选择失效，也要允许逐个取消。
        return (
            selected.value.includes(alias) || !!moodAction(card.value, [...selected.value, alias])
        );
    }
    const checkLabel = computed(() =>
        action.value?.wind
            ? messages.wind
            : selected.value.length
              ? labels.poolCheck
              : labels.pushCheck,
    );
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
            syncSelection();
            message.value = success;
        } catch (e) {
            message.value = e instanceof Error ? e.message : String(e);
        }
    }
    return {
        selected,
        action,
        actionLabel,
        checkLabel,
        modifier,
        canPick,
        clearSelection: () => local(panel.clearSelection),
        toggleMood: (alias: string) => canPick(alias) && local(() => panel.toggleMood(alias)),
        actOnSelection: () =>
            local(() => {
                if (card.value) panel.actOnSelection(card.value, modifier.value);
            }, actionLabel.value + messages.commandSent),
        dry: () => run(() => panel.autoDry(name.value), messages.dryingDone),
    };
}
