import { writeSettings } from '../platform/settings.ts';
import type { SettingsPatch } from '../types/models.ts';
import { check, readList, scopeKey, grants, type Storage } from '../platform/storage.ts';
import type { Scope, VisibilityMode, Rule, Edit } from '../types/models.ts';
// Missing rules keep the original PC default and explicit overview grants.
export function visibleNames(
    { pcs, rendered }: { pcs: string[]; rendered: string[] },
    rule?: Rule,
    overview = false,
) {
    if (rule?.mode === 'all' || (!rule && overview)) return [...rendered];
    const allowed = rule?.mode === 'pc' || !rule ? pcs : (rule.names ?? []);
    return rendered.filter((n) => allowed.includes(n));
}

export function changeRule(
    config: Scope,
    viewer: string,
    mode: VisibilityMode,
    names: string[] = [],
    lockSelf = true,
) {
    config.viewers = config.viewers.filter((r) => r.viewer !== viewer);
    if (mode === 'default') return;
    const rule: Rule =
        mode === 'custom'
            ? { viewer, names: [...new Set(lockSelf ? [viewer, ...names] : names)] }
            : { viewer, mode };
    config.viewers.push(rule);
}
export function createScope(
    ei: EIApi,
    { read, write }: Storage,
    edit: Edit,
    gm: () => void,
    changed: () => void,
) {
    async function canSeeAll() {
        return ei.isGM || readList(await read(grants)).includes(ei.me);
    }
    async function rosterConfig() {
        const [roster, stored] = await Promise.all([ei.read('角色.玩家'), read(scopeKey)]);
        const config: Scope = (typeof stored === 'string' && stored
            ? JSON.parse(stored)
            : stored) || {
            room: null,
            viewers: [],
        };
        const pcs: string[] = Array.isArray(roster) ? roster : ei.now.players;
        const npcs = ei.now.npcs ?? [];
        const available = [...new Set([...pcs, ...npcs])];
        const rendered = available.filter((n) =>
            config.room ? config.room.includes(n) : pcs.includes(n),
        );
        return { pcs, npcs, config, rendered };
    }
    async function visibleActors() {
        const viewer = ei.me;
        const { pcs, config, rendered } = await rosterConfig();
        const rule = config.viewers.find((r) => r.viewer === viewer);
        const all = ei.isGM || (!rule && (await canSeeAll()));
        check(viewer === ei.me, '观看角色已切换');
        return ei.isGM ? rendered : visibleNames({ pcs, rendered }, rule, all);
    }
    return {
        canSeeAll,
        rosterConfig,
        visibleActors,
        saveSettings(changes: SettingsPatch) {
            return edit(async () => {
                await writeSettings(ei, changes);
                changed();
            });
        },
        async scopeSettings() {
            gm();
            return { ...(await rosterConfig()), overview: readList(await read(grants)) };
        },
        setScope(
            viewer: string | null,
            names: string[] | null,
            mode: VisibilityMode = names === null ? 'default' : 'custom',
        ) {
            return edit(async () => {
                const { pcs, npcs, config } = await rosterConfig();
                check(viewer === null || pcs.includes(viewer), '未知观看角色');
                check(
                    names === null ||
                        (Array.isArray(names) && names.every((n) => [...pcs, ...npcs].includes(n))),
                    '未知角色',
                );
                if (viewer === null) config.room = names;
                else {
                    changeRule(config, viewer, mode, names ?? [], false);
                }
                await writeSettings(ei, { config });
                changed();
            });
        },
        grantView(name: string, enabled: boolean) {
            return edit(async () => {
                const list = new Set(readList(await read(grants)));
                if (enabled) {
                    check(ei.now.players.includes(name), '未找到玩家角色');
                    list.add(name);
                } else list.delete(name);
                await write(grants, [...list]);
            });
        },
    };
}
