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
}: {
    ei: EIApi;
    storage: Storage;
    commands: ReturnType<typeof createCommands>;
    character: ReadCard;
}) {
    const unfinished = new Map<string, Pending>();
    let busy = false;

    function authorize(name: string, viewer: string) {
        check(ei.me === viewer && (ei.isGM || viewer === name), messages.infiltrationDenied);
    }
    async function commit(name: string, pending: Pending) {
        const { viewer, entry } = pending;
        const current = await character(name);
        const records = current.fragments.map(({ index, ...record }) => record);
        const pointer = number(Number((await storage.read('梦的指针')) ?? 0));
        const attempt = pending.attempt;
        // A lost acknowledgement must not append the same row or advance twice.
        const applied =
            attempt &&
            pointer > attempt.pointer &&
            pending.aliases.every((a) =>
                current.moods.some((m) => m.alias === a && m.state === 2),
            ) &&
            records[attempt.index]?.description === entry.description;
        authorize(name, viewer);
        if (!applied) {
            check(
                !attempt || (pointer === attempt.pointer && records.length === attempt.index),
                messages.settlementConflict,
            );
            check(
                pending.aliases.every((a) => current.wet.includes(a)),
                attempt ? messages.wetChanged : messages.selectWet,
            );
            const patch = {
                ...Object.fromEntries(
                    pending.aliases.map((a) => [path(name, '心境表') + '.' + a + '.状态', '沉底']),
                ),
                [path(name, fragmentKey)]: checkedTable([...records, entry]),
                梦的指针: number(pointer + 1),
            };
            pending.attempt = { pointer, index: records.length };
            unfinished.set(name, pending);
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
            const saved = unfinished.get(name);
            if (retry) {
                check(saved && saved.viewer === viewer, messages.noPending);
                return await commit(name, saved);
            }
            check(!saved, messages.retryFirst);
            check(typeof text === 'string' && text.trim(), messages.fragmentRequired);
            check(
                Array.isArray(aliases) &&
                    aliases.length === 3 &&
                    new Set(aliases).size === 3 &&
                    aliases.every((a) => typeof a === 'string'),
                messages.selectWet,
            );
            const entry = { description: text.trim() };
            await commit(name, { viewer, entry, aliases: [...aliases] });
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
