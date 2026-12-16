import { ref, computed, watch } from 'vue';
import { portraitRow } from '../platform/settings.ts';
import { visibleNames, changeRule } from '../domain/scope.ts';
import { usePortraits } from './usePortraits.js';

const copy = (value) => JSON.parse(JSON.stringify(value));
const differs = (a, b) => JSON.stringify(a) !== JSON.stringify(b);
const ruleFor = (config, viewer) => config.viewers.find((r) => r.viewer === viewer);

export function useSettings(view, speed, light) {
    const { gm, name, card, scopeSettings, previewCharacter, selectActor, message } = view;
    const draft = ref(null),
        saving = ref(false),
        error = ref('');
    const editing = computed(() => !!draft.value);
    const admin = computed(() => gm.value && !!draft.value?.config);
    const focus = computed(() => (admin.value ? draft.value.actor : name.value));
    const row = computed(() => draft.value?.rows?.find((r) => r.actor === focus.value));
    const preview = computed(() =>
        admin.value ? { row: row.value, fallback: draft.value.image } : null,
    );
    const portraits = usePortraits(view.host, focus, message, preview);
    const previewCard = ref(null);
    const sceneCard = computed(() =>
        admin.value && focus.value !== name.value ? previewCard.value : card.value,
    );
    let original;
    const roster = computed(() => {
        const d = draft.value;
        if (!admin.value) return view.names.value;
        return d.available.filter((n) => (d.config.room ?? d.pcs).includes(n));
    });
    const isPC = computed(() => admin.value && draft.value.pcs.includes(focus.value));
    const rule = computed(() => isPC.value && ruleFor(draft.value.config, focus.value));
    const allowed = computed(() =>
        isPC.value
            ? visibleNames(
                  { pcs: draft.value.pcs, rendered: roster.value },
                  rule.value,
                  draft.value.overview.includes(focus.value),
              )
            : [],
    );
    const mode = computed(() => rule.value?.mode ?? (rule.value ? 'custom' : 'default'));
    const changedNames = computed(() => {
        const d = draft.value;
        if (!admin.value) return [];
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
            d &&
            (d.speed !== original.speed ||
                d.light !== original.light ||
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
            if (!stale) message.value = e.message;
        }
    });
    watch(gm, close);
    function reset() {
        const actor = focus.value;
        draft.value = copy(original);
        if (admin.value && roster.value.includes(actor)) draft.value.actor = actor;
        error.value = '';
    }
    function defaults() {
        draft.value.speed = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1;
        draft.value.light = 1;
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
            const data = { speed: speed.value, light: light.value };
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
            message.value = e.message;
        } finally {
            saving.value = false;
        }
    }
    function setRoster(names, automatic = false) {
        const d = draft.value;
        const added = names.find((n) => !roster.value.includes(n));
        d.config.room = automatic ? null : names;
        if (added || !names.includes(d.actor)) d.actor = added ?? names[0] ?? '';
    }
    function setRule(mode, names) {
        changeRule(draft.value.config, focus.value, mode, names);
    }
    async function save() {
        if (saving.value) return;
        const d = draft.value;
        saving.value = true;
        error.value = '';
        try {
            if (d.config) {
                const changes = {};
                if (differs(d.config, original.config)) changes.config = copy(d.config);
                if (d.image !== original.image) changes.image = d.image;
                const rows = d.rows.filter((r, i) => differs(r, original.rows[i]));
                if (rows.length) changes.rows = copy(rows);
                if (!gm.value || draft.value !== d) return;
                if (Object.keys(changes).length) await view.saveSettings(changes);
                if (changes.rows || 'image' in changes) await portraits.refresh();
                if (d.actor && d.actor !== name.value && view.host.isGM) await selectActor(d.actor);
            }
            speed.value = d.speed;
            light.value = d.light;
            close();
        } catch (e) {
            error.value = e.message;
        } finally {
            saving.value = false;
        }
    }
    return {
        draft,
        admin,
        editing,
        focus,
        row,
        portraits,
        sceneCard,
        roster,
        isPC,
        mode,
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
