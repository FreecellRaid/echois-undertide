import { useActorPicker } from '../../../composables/useActorPicker.ts';
import { computed, ref, watch } from 'vue';
import type { PanelView } from '../../../composables/panel.ts';
import { changeRule, ruleFor, visibleNames } from '../../../domain/scope.ts';
import type { Card, Scope } from '../../../types/models.ts';

type Draft = Awaited<ReturnType<PanelView['scopeSettings']>> & {
    actor: string;
    available: string[];
};
export type Settings = ReturnType<typeof useSettings>;

function copyScope(scope: Scope): Scope {
    return {
        room: scope.room && [...scope.room],
        viewers: Object.fromEntries(
            Object.entries(scope.viewers).map(([viewer, names]) => [viewer, [...names]]),
        ),
    };
}

export function useSettings(view: PanelView, followSelection = true) {
    const { gm, name, card, message } = view;
    const draft = ref<Draft | null>(null);
    const saving = ref(false);
    const error = ref('');
    const preview = ref<Card | null>(null);
    let original: Draft;
    const admin = computed(() => gm.value && !!draft.value);
    const focus = computed(() => draft.value?.actor ?? name.value);
    const sceneCard = computed(() => (focus.value === name.value ? card.value : preview.value));
    const roster = computed(() => {
        const d = draft.value;
        if (!d) return view.names.value;
        return d.available.filter((n) => (d.config.room ?? d.pcs).includes(n));
    });
    const isPC = computed(() => !!draft.value?.pcs.includes(focus.value));
    const rule = computed(() => draft.value && ruleFor(draft.value.config, focus.value));
    const automatic = computed(() => rule.value == null);
    const allowed = computed(() =>
        draft.value && isPC.value
            ? visibleNames(roster.value, draft.value.pcs, rule.value ?? undefined)
            : [],
    );
    const dirty = computed(
        () =>
            !!draft.value && JSON.stringify(draft.value.config) !== JSON.stringify(original.config),
    );
    const changedNames = computed(() => {
        const d = draft.value;
        if (!d) return [];
        return roster.value.filter(
            (n) =>
                !original.rendered.includes(n) ||
                JSON.stringify(ruleFor(d.config, n)) !==
                    JSON.stringify(ruleFor(original.config, n)),
        );
    });

    watch(focus, async (actor, _, cleanup) => {
        let stale = false;
        cleanup(() => (stale = true));
        preview.value = null;
        if (!admin.value || !actor || actor === name.value) return;
        try {
            const snapshot = await view.previewCharacter(actor);
            if (!stale) preview.value = snapshot;
        } catch (e) {
            if (!stale) message.value = (e as Error).message;
        }
    });
    function close() {
        draft.value = null;
        error.value = '';
    }
    watch(view.viewer, close);
    function reset() {
        const actor = original.rendered.includes(focus.value) ? focus.value : original.actor;
        draft.value = { ...original, actor, config: copyScope(original.config) };
        error.value = '';
    }
    async function toggle() {
        if (!gm.value || saving.value) return;
        if (draft.value) return save();
        saving.value = true;
        try {
            const scope = await view.scopeSettings();
            if (!view.host.isGM) return;
            original = {
                ...scope,
                actor: name.value,
                available: [...new Set([...scope.pcs, ...scope.npcs])],
            };
            reset();
        } catch (e) {
            message.value = (e as Error).message;
        } finally {
            saving.value = false;
        }
    }
    function setRoster(selection: string[] | null) {
        const d = draft.value;
        if (!d) return;
        const names = selection ?? d.pcs;
        const added = names.find((n) => !roster.value.includes(n));
        d.config.room = selection;
        if (added || !names.includes(d.actor)) d.actor = added ?? names[0] ?? '';
    }
    function setRule(names: string[] | null) {
        if (draft.value && isPC.value) changeRule(draft.value.config, focus.value, names);
    }
    async function save() {
        const d = draft.value;
        if (!d || !admin.value || saving.value) return;
        saving.value = true;
        error.value = '';
        try {
            if (dirty.value) await view.saveSettings({ config: copyScope(d.config) });
            if (draft.value !== d || !view.host.isGM) return;
            if (followSelection && d.actor && d.actor !== name.value && roster.value.includes(d.actor))
                await view.selectActor(d.actor);
            close();
        } catch (e) {
            error.value = (e as Error).message;
        } finally {
            saving.value = false;
        }
    }
    return {
        ...useActorPicker(view, draft, () => original),
        draft,
        admin,
        editing: admin,
        focus,
        sceneCard,
        roster,
        isPC,
        automatic,
        allowed,
        changedNames,
        saving,
        dirty,
        close,
        reset,
        error,
        toggle,
        setRoster,
        setRule,
        save,
    };
}
