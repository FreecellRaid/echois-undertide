import messages from '../resources/messages.json' with { type: 'json' };
import { check, path, type Storage } from '../platform/storage.ts';
import type { Card, MoodState, FragmentRow } from '../types/models.ts';
import type { createScope } from './scope.ts';
export function createCharacters(
    ei: EIApi,
    { roleField, moodRows }: Storage,
    { visibleActors, rosterConfig, canSeeAll }: ReturnType<typeof createScope>,
    actor: () => string,
    gm: () => void,
    fragments: (name: string) => Promise<FragmentRow[]>,
) {
    async function character(name = actor()) {
        return readCard(name, visibleActors);
    }
    async function previewCharacter(name: string) {
        return readCard(name, async () => {
            gm();
            const { pcs, npcs } = await rosterConfig();
            return [...pcs, ...npcs];
        });
    }
    async function readCard(name: string, allowed: () => Promise<string[]>): Promise<Card> {
        const viewer = ei.me;
        check((await allowed()).includes(name), messages.accessDenied);
        const privateNotes = viewer === name || (await canSeeAll());
        const [table, records] = await Promise.all([
            moodRows(name),
            privateNotes ? fragments(name) : [],
        ]);
        const moods = await Promise.all(
            table.map(async (row) => {
                const state = await roleField(path(name, row.alias));
                check(
                    [0, 1, 2, '0', '1', '2'].includes(state) ||
                        (row.region === 'pool' && [3, '3'].includes(state)),
                    messages.invalidMood + row.alias,
                );
                return { ...row, state: Number(state) as MoodState };
            }),
        );
        check(viewer === ei.me && (await allowed()).includes(name), messages.permissionChanged);
        // Only ordinary pool wets count toward infiltration. Resurfaced moods can still dry.
        const wet = moods.filter((m) => m.region === 'pool' && m.state === 1).map((m) => m.alias);
        return {
            name,
            moods,
            fragments: records.map(({ description }, index) => ({ index, description })),
            wet,
            infiltrationDue: wet.length >= 3,
        };
    }
    return {
        character,
        previewCharacter,
        async needsInfiltration(name: string) {
            const viewer = ei.me;
            check((await visibleActors()).includes(name), messages.accessDenied);
            const pool = (await moodRows(name)).filter((row) => row.region === 'pool');
            const states = await Promise.all(pool.map((row) => roleField(path(name, row.alias))));
            return (
                viewer === ei.me &&
                states.filter((state) => state === 1 || state === '1').length >= 3
            );
        },
        async overview() {
            const viewer = ei.me;
            const names = await visibleActors();
            const cards = await Promise.all(names.map((name) => character(name)));
            const allowed = await visibleActors();
            check(
                viewer === ei.me && names.every((n) => allowed.includes(n)),
                messages.permissionChanged,
            );
            return cards;
        },
    };
}
