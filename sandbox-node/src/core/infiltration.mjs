import { fragmentKey, checkedTable } from './fragments.mjs';
import { check, number, path } from './storage.mjs';

// Only a failed final batch needs recovery. Never publish an intermediate event.
export function createInfiltration({ ei, storage, commands, character, fragments }) {
    const unfinished = new Map();
    let busy = false;

    function authorize(name, viewer) {
        check(ei.me === viewer && (ei.isGM || viewer === name), '只能结算自己角色的渗透');
    }
    async function commit(name, pending) {
        const { viewer, entry } = pending;
        const records = await fragments(name);
        const pointer = number(Number((await storage.read('梦的指针')) ?? 0));
        const attempt = pending.attempt;
        // A lost acknowledgement must not append the same row or advance twice.
        const applied =
            attempt && pointer > attempt.pointer && records[attempt.index]?.描述 === entry.描述;
        authorize(name, viewer);
        if (!applied) {
            check(
                !attempt || (pointer === attempt.pointer && records.length === attempt.index),
                '碎片或梦的指针已变化，请先核对结算记录',
            );
            const patch = {
                [path(name, fragmentKey)]: checkedTable([...records, entry]),
                梦的指针: number(pointer + 1),
            };
            pending.attempt = { pointer, index: records.length };
            await ei.assign(patch, 'scope');
        }
        unfinished.delete(name);
        await commands.announceFragment(name, entry.描述);
    }

    async function settle(name, aliases, text, retry) {
        const viewer = ei.me;
        authorize(name, viewer);
        check(!busy, '正在结算渗透');
        busy = true;
        try {
            const card = await character(name);
            const saved = unfinished.get(name);
            if (retry) {
                check(saved && saved.viewer === viewer, '没有待补记的渗透');
                check(
                    saved.aliases.every((a) =>
                        card.moods.some((m) => m.别名 === a && m.state === 2),
                    ),
                    '沉底心境已改变，请核对角色卡',
                );
                return await commit(name, saved);
            }
            check(!saved, '请先补记上一次渗透');
            check(typeof text === 'string' && text.trim(), '请填写怪诞碎片');
            check(
                Array.isArray(aliases) &&
                    aliases.length === 3 &&
                    new Set(aliases).size === 3 &&
                    aliases.every((a) => card.wet.includes(a)),
                '请重新选择三个潮汐池湿格',
            );
            const entry = { 描述: text.trim() };
            checkedTable([...(await fragments(name)), entry]);
            authorize(name, viewer);
            await commands.setMoods(name, aliases, 2, true);
            unfinished.set(name, { viewer, entry, aliases: [...aliases] });
            await commit(name, unfinished.get(name));
        } finally {
            busy = false;
        }
    }
    return {
        settleInfiltration: (name, aliases, text) => settle(name, aliases, text, false),
        retryInfiltration: (name) => settle(name, null, null, true),
        needsFragmentRetry: (name) => unfinished.get(name)?.viewer === ei.me,
    };
}
