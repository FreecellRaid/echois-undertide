import fields from '../resources/fields.json' with { type: 'json' };
import messages from '../resources/messages.json' with { type: 'json' };
import { writeSettings } from '../platform/settings.ts';
import { check, readList, scopeKey, type Storage } from '../platform/storage.ts';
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

// 旧版的动态快捷项按当前名单展开。新配置不再读取独立的全览名单。
async function readScope(
    read: Storage['read'],
    pcs: string[],
    available: string[],
): Promise<Scope> {
    const raw = await read(scopeKey);
    if (raw == null) return { room: null, viewers: {} };
    const stored =
        raw === '' ? { room: null, viewers: [] } : typeof raw === 'string' ? JSON.parse(raw) : raw;
    check(stored && (stored.room === null || isNames(stored.room)), messages.invalidScope);
    const { room, viewers } = stored;
    if (!Array.isArray(viewers)) {
        check(
            viewers && typeof viewers === 'object' && Object.values(viewers).every(isNames),
            messages.invalidScope,
        );
        return { room, viewers: { ...viewers } };
    }
    const rendered = available.filter((name) => (room ?? pcs).includes(name));
    const config: Scope = { room, viewers: {} };
    for (const viewer of readList(await read('overviewActors')))
        changeRule(config, viewer, rendered);
    for (const rule of viewers) {
        const names =
            rule.mode === 'all'
                ? rendered
                : rule.mode === 'pc'
                  ? visibleNames(rendered, pcs)
                  : rule.names;
        check(typeof rule.viewer === 'string' && isNames(names), messages.invalidScope);
        changeRule(config, rule.viewer, names);
    }
    return config;
}

export function createScope(
    ei: EIApi,
    { read, roleField }: Storage,
    edit: Edit,
    gm: () => void,
    changed: () => void,
) {
    async function rosterConfig() {
        const roster = await roleField(fields.players);
        const pcs: string[] = Array.isArray(roster) ? roster : ei.now.players;
        const npcs = ei.now.npcs ?? [];
        const available = [...new Set([...pcs, ...npcs])];
        const config = await readScope(read, pcs, available);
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
