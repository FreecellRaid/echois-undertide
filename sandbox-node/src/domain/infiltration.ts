import messages from '../resources/messages.json' with { type: 'json' };
import type { ReadCard, FragmentRow } from '../types/models.ts';
import type { Storage } from '../platform/storage.ts';
import type { createCommands } from '../platform/commands.ts';
import { checkedTable } from './fragments.ts';
import { fragmentKey, check, number, path } from '../platform/storage.ts';

type Pending = {
    viewer: string;
    entry: FragmentRow;
    aliases: string[];
    attempt?: { pointer: number; index: number };
};

// Only a failed final batch needs recovery. Never publish an intermediate event.
export function createInfiltration({
    ei,
    storage,
    commands,
    character,
    fragments,
}: {
    ei: EIApi;
    storage: Storage;
    commands: ReturnType<typeof createCommands>;
    character: ReadCard;
    fragments: (name: string) => Promise<FragmentRow[]>;
}) {
    const unfinished = new Map<string, Pending>();
    let busy = false;

    function authorize(name: string, viewer: string) {
        check(ei.me === viewer && (ei.isGM || viewer === name), messages.infiltrationDenied);
    }
    async function commit(name: string, pending: Pending) {
        const { viewer, entry } = pending;
        const records = await fragments(name);
        const pointer = number(Number((await storage.read('dreamPointer')) ?? 0));
        const attempt = pending.attempt;
        // A lost acknowledgement must not append the same row or advance twice.
        const applied =
            attempt &&
            pointer > attempt.pointer &&
            records[attempt.index]?.description === entry.description;
        authorize(name, viewer);
        if (!applied) {
            check(
                !attempt || (pointer === attempt.pointer && records.length === attempt.index),
                messages.settlementConflict,
            );
            const patch = {
                [path(name, fragmentKey)]: checkedTable([...records, entry]),
                dreamPointer: number(pointer + 1),
            };
            pending.attempt = { pointer, index: records.length };
            await storage.batch(patch);
        }
        unfinished.delete(name);
        await commands.announceFragment(name, entry.description);
    }

    async function settle(name: string, aliases: string[], text: string, retry: boolean) {
        const viewer = ei.me;
        authorize(name, viewer);
        check(!busy, messages.settling);
        busy = true;
        try {
            const card = await character(name);
            const saved = unfinished.get(name);
            if (retry) {
                check(saved && saved.viewer === viewer, messages.noPending);
                check(
                    saved.aliases.every((a) =>
                        card.moods.some((m) => m.alias === a && m.state === 2),
                    ),
                    messages.changedSunk,
                );
                return await commit(name, saved);
            }
            check(!saved, messages.retryFirst);
            check(typeof text === 'string' && text.trim(), messages.fragmentRequired);
            check(
                Array.isArray(aliases) &&
                    aliases.length === 3 &&
                    new Set(aliases).size === 3 &&
                    aliases.every((a) => card.wet.includes(a)),
                messages.selectWet,
            );
            const entry = { description: text.trim() };
            checkedTable([...(await fragments(name)), entry]);
            authorize(name, viewer);
            await commands.setMoods(name, aliases, 2, true);
            unfinished.set(name, { viewer, entry, aliases: [...aliases] });
            await commit(name, unfinished.get(name)!);
        } finally {
            busy = false;
        }
    }
    return {
        settleInfiltration: (name: string, aliases: string[], text: string) =>
            settle(name, aliases, text, false),
        retryInfiltration: (name: string) => settle(name, [], '', true),
        needsFragmentRetry: (name: string) => unfinished.get(name)?.viewer === ei.me,
    };
}
