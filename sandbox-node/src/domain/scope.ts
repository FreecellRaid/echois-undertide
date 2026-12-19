import fields from '../resources/fields.json' with { type: 'json' };
import messages from '../resources/messages.json' with { type: 'json' };
import { writeSettings } from '../platform/settings.ts';
import { check, scopeKey, type Storage } from '../platform/storage.ts';
import type { Scope, SettingsPatch, Edit } from '../types/models.ts';

export function ruleFor(config: Scope, viewer: string) {
    return Object.hasOwn(config.viewers, viewer) ? config.viewers[viewer] : undefined;
}

export function changeRule(config: Scope, viewer: string, names: string[] | null) {
    if (names === null) delete config.viewers[viewer];
    else config.viewers = { ...config.viewers, [viewer]: [...new Set(names)] };
}

export function visibleNames(rendered: string[], pcs: string[], names?: string[]) {
    return rendered.filter((n) => (names ?? pcs).includes(n));
}

const isNames = (value: unknown): value is string[] =>
    Array.isArray(value) && value.every((name) => typeof name === 'string');

function validateScope(value: unknown): asserts value is Scope {
    check(
        value !== null &&
            typeof value === 'object' &&
            'room' in value &&
            (value.room === null || isNames(value.room)) &&
            'viewers' in value &&
            value.viewers !== null &&
            typeof value.viewers === 'object' &&
            !Array.isArray(value.viewers) &&
            Object.values(value.viewers).every(isNames),
        messages.invalidScope,
    );
}

export function createScope(
    ei: EIApi,
    { read, roleField }: Storage,
    edit: Edit,
    gm: () => void,
    changed: () => void,
) {
    async function rosterConfig() {
        const [roster, stored] = await Promise.all([roleField(fields.players), read(scopeKey)]);
        const config =
            stored == null
                ? { room: null, viewers: {} }
                : { room: stored.头像栏, viewers: stored.个人名单 };
        validateScope(config);
        const pcs: string[] = Array.isArray(roster) ? roster : ei.now.players;
        const npcs = ei.now.npcs ?? [];
        const available = [...new Set([...pcs, ...npcs])];
        const rendered = available.filter((n) => (config.room ?? pcs).includes(n));
        return { pcs, npcs, config, rendered };
    }
    async function visibleActors() {
        const viewer = ei.me;
        const { pcs, config, rendered } = await rosterConfig();
        check(viewer === ei.me, messages.viewerChanged);
        return ei.isGM ? rendered : visibleNames(rendered, pcs, ruleFor(config, viewer));
    }
    async function save(changes: SettingsPatch) {
        if (changes.config !== undefined) validateScope(changes.config);
        await writeSettings(ei, changes);
        changed();
    }
    return {
        rosterConfig,
        visibleActors,
        saveSettings(changes: SettingsPatch) {
            return edit(() => save(changes));
        },
        async scopeSettings() {
            gm();
            return rosterConfig();
        },
        setScope(viewer: string | null, names: string[] | null) {
            return edit(async () => {
                const { pcs, npcs, config, rendered } = await rosterConfig();
                check(viewer === null || pcs.includes(viewer), messages.unknownViewer);
                const options = viewer === null ? [...pcs, ...npcs] : rendered;
                check(
                    names === null || (isNames(names) && names.every((n) => options.includes(n))),
                    messages.unknownActor,
                );
                if (viewer === null) config.room = names;
                else changeRule(config, viewer, names);
                await save({ config });
            });
        },
    };
}
