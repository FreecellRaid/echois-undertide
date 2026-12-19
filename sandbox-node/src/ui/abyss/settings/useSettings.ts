import { useActorPicker } from '../../../composables/useActorPicker.ts';
import { defaultQuality, type Quality } from '../scene/waterMotion.ts';
import { ref, computed, watch } from 'vue';
import { portraitRow } from '../../../platform/settings.ts';
import { visibleNames, changeRule, ruleFor } from '../../../domain/scope.ts';
import { usePortraits } from './usePortraits.ts';

import type { Ref } from 'vue';
import type { PanelView } from '../../../composables/panel.ts';
import type { Card, Portrait, Scope, SettingsPatch } from '../../../types/models.ts';
export type Draft = {
    quality: Quality;
    speed: number;
    light: number;
    admin: boolean;
    actor: string;
    image: string;
    config: Scope;
    pcs: string[];
    rendered: string[];
    available: string[];
    rows: Portrait[];
};
export type Settings = ReturnType<typeof useSettings>;
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const differs = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);
export function useSettings(view: PanelView, display: { speed: Ref<number>; light: Ref<number> }) {
    const { speed, light } = display;
    const quality = ref<Quality>(defaultQuality());
    const { gm, name, card, scopeSettings, previewCharacter, selectActor, message } = view;
    const draft = ref<Draft | null>(null),
        saving = ref(false),
        error = ref('');
    // 仅限本次打开。临时降档保留用户选中的上限，手动换档后重新评估。
    const requested = computed(() => draft.value?.quality ?? quality.value);
    const effective = ref<Quality>(requested.value);
    watch(requested, (value) => {
        effective.value = value;
    });
    function reduceQuality() {
        effective.value = effective.value === 'fine' ? 'standard' : 'still';
    }
    const editing = computed(() => !!draft.value);
    const adminDraft = computed(() => (gm.value && draft.value?.admin ? draft.value : null));
    const admin = computed(() => adminDraft.value !== null);
    const focus = computed(() => adminDraft.value?.actor ?? name.value);
    const row = computed(() => draft.value?.rows?.find((r) => r.actor === focus.value));
    const preview = computed(() =>
        adminDraft.value ? { row: row.value, fallback: adminDraft.value.image } : null,
    );
    const portraits = usePortraits(view.host, focus, message, preview);
    const previewCard = ref<Card | null>(null);
    const sceneCard = computed(() =>
        admin.value && focus.value !== name.value ? previewCard.value : card.value,
    );
    let original: Draft;
    const roster = computed(() => {
        const d = adminDraft.value;
        if (!d) return view.names.value;
        return d.available.filter((n) => (d.config.room ?? d.pcs).includes(n));
    });
    const isPC = computed(() => !!adminDraft.value?.pcs.includes(focus.value));
    const rule = computed(() =>
        adminDraft.value ? ruleFor(adminDraft.value.config, focus.value) : undefined,
    );
    const allowed = computed(() => {
        const d = adminDraft.value;
        if (!d || !isPC.value) return [];
        return visibleNames(roster.value, d.pcs, rule.value);
    });
    const automatic = computed(() => rule.value === undefined);
    const changedNames = computed(() => {
        const d = adminDraft.value;
        if (!d) return [];
        return d.rows
            .filter(
                (r, i) =>
                    differs(r, original.rows[i]) ||
                    differs(ruleFor(d.config, r.actor), ruleFor(original.config, r.actor)) ||
                    (!original.rendered.includes(r.actor) && roster.value.includes(r.actor)),
            )
            .map((r) => r.actor);
    });
    const dirty = computed(() => {
        const d = draft.value;
        return (
            !!d &&
            (d.speed !== original.speed ||
                d.light !== original.light ||
                d.quality !== original.quality ||
                d.image !== original.image ||
                differs(d.config, original.config) ||
                differs(d.rows, original.rows))
        );
    });
    watch([focus, admin], async ([n, active], _, cleanup) => {
        let stale = false;
        cleanup(() => (stale = true));
        previewCard.value = null;
        if (!active || !n || n === name.value) return;
        try {
            const snapshot = await previewCharacter(n);
            if (!stale) previewCard.value = snapshot;
        } catch (e) {
            if (!stale) message.value = (e as Error).message;
        }
    });
    watch(view.viewer, close);
    function reset() {
        const actor = focus.value;
        draft.value = copy(original);
        if (admin.value && roster.value.includes(actor)) draft.value.actor = actor;
        error.value = '';
    }
    function defaults() {
        if (!draft.value) return;
        draft.value.speed = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1;
        draft.value.light = 1;
        draft.value.quality = defaultQuality();
        effective.value = draft.value.quality;
        if (row.value) Object.assign(row.value, portraitRow(focus.value));
    }
    function close() {
        draft.value = null;
        error.value = '';
    }
    async function toggle() {
        if (saving.value) return;
        if (editing.value) return save();
        saving.value = true;
        try {
            const data: Draft = {
                quality: quality.value,
                speed: speed.value,
                light: light.value,
                actor: name.value,
                image: '',
                config: { room: null, viewers: {} },
                pcs: [],
                rendered: [],
                available: [],
                rows: [],
                admin: gm.value,
            };
            if (gm.value) {
                const [scope] = await Promise.all([scopeSettings(), portraits.refresh()]);
                if (!view.host.isGM) return;
                const available = [...new Set([...scope.pcs, ...scope.npcs])];
                const rows = available.map((n) => ({
                    ...portraitRow(n),
                    ...portraits.rows.value.find((r) => r.actor === n),
                }));
                Object.assign(data, scope, {
                    available,
                    rows,
                    actor: name.value,
                    image: portraits.defaultImage.value,
                });
            }
            original = copy(data);
            draft.value = copy(data);
        } catch (e) {
            message.value = (e as Error).message;
        } finally {
            saving.value = false;
        }
    }
    function setRoster(selection: string[] | null) {
        const d = adminDraft.value;
        if (!d) return;
        const names = selection ?? d.pcs;
        const added = names.find((n) => !roster.value.includes(n));
        d.config.room = selection;
        if (added || !names.includes(d.actor)) d.actor = added ?? names[0] ?? '';
    }
    function setRule(names: string[] | null) {
        const d = adminDraft.value;
        if (d && isPC.value)
            changeRule(d.config, focus.value, names === null ? names : [focus.value, ...names]);
    }
    async function save() {
        const d = draft.value;
        if (!d || saving.value) return;
        saving.value = true;
        error.value = '';
        try {
            if (d.admin) {
                const changes: SettingsPatch = {};
                if (differs(d.config, original.config)) changes.config = copy(d.config);
                if (d.image !== original.image) changes.image = d.image;
                const rows = d.rows.filter((r, i) => differs(r, original.rows[i]));
                if (rows.length) changes.rows = copy(rows);
                if (!gm.value || draft.value !== d) return;
                if (Object.keys(changes).length) await view.saveSettings(changes);
                if (changes.rows || 'image' in changes) await portraits.refresh();
                if (
                    d.actor &&
                    d.actor !== name.value &&
                    roster.value.includes(d.actor) &&
                    view.host.isGM
                )
                    await selectActor(d.actor);
            }
            quality.value = d.quality;
            speed.value = d.speed;
            light.value = d.light;
            close();
        } catch (e) {
            error.value = (e as Error).message;
        } finally {
            saving.value = false;
        }
    }
    return {
        ...useActorPicker(
            view,
            adminDraft,
            () => original,
            (current, baseline) => {
                for (const actor of current.available) {
                    if (current.rows.some((r) => r.actor === actor)) continue;
                    const row = {
                        ...portraitRow(actor),
                        ...portraits.rows.value.find((r) => r.actor === actor),
                    };
                    baseline.rows.push(row);
                    current.rows.push({ ...row });
                }
            },
        ),
        draft,
        effective,
        reduceQuality,
        admin,
        editing,
        focus,
        row,
        portraits,
        sceneCard,
        roster,
        isPC,
        automatic,
        allowed,
        changedNames,
        saving,
        dirty,
        reset,
        defaults,
        error,
        toggle,
        setRoster,
        setRule,
        save,
    };
}
