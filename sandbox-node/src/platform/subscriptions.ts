import { fragmentKey } from '../domain/fragments.ts';
import { roomKeys, scopeKey, grants, path, type Storage } from './storage.ts';
export function subscribePanel(
    ei: EIApi,
    { moodRows }: Storage,
    actor: () => string,
    visibleActors: () => Promise<string[]>,
    changed: () => void,
    reset: () => void,
) {
    const offs = [
        ei.subscribe('角色.玩家', changed),
        ...[...roomKeys, scopeKey].map((k) => ei.subscribe(k, changed, 'scope')),
    ];
    let cardOffs: (() => void)[] = [];
    let generation = 0;
    // Observe one inspected card at a time to stay within EI's 32-path limit.
    function clearCard() {
        generation++;
        for (const off of cardOffs) off();
        cardOffs = [];
    }
    async function watchCharacter(name = actor()) {
        clearCard();
        const generationAtStart = generation;
        if (!name || !(await visibleActors()).includes(name) || generation !== generationAtStart)
            return;
        const bind = (key: string, cb: () => void) =>
            cardOffs.push(ei.subscribe(path(name, key), cb));
        const refresh = () => {
            void watchCharacter(name).catch(changed);
            changed();
        };
        bind('心境表', refresh);
        bind(fragmentKey, changed);
        const rows = await moodRows(name);
        if (generation !== generationAtStart) return;
        for (const key of new Set(rows.map((r) => r.alias))) bind(key, changed);
    }
    const follow = () => {
        void watchCharacter(actor()).catch(changed);
    };
    offs.push(
        ei.subscribe('当前.观看者', () => {
            reset();
            follow();
        }),
        ei.subscribe(
            grants,
            () => {
                follow();
                changed();
            },
            'scope',
        ),
    );
    return {
        follow,
        watchCharacter,
        dispose() {
            clearCard();
            offs.forEach((off) => off());
        },
    };
}
