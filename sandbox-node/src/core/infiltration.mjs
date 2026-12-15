import { fragmentKey, check, number, path } from './storage.mjs';

// Only a failed final batch needs recovery. Never publish an intermediate event.
export function createInfiltration({ ei, storage, commands, character, fragments }) {
    const unfinished = new Map();
    let busy = false;

    function authorize(name, viewer) {
        check(ei.me === viewer && (ei.isGM || viewer === name), '只能结算自己角色的渗透');
    }
    function encode(records, entry) {
        const value = JSON.stringify([...records, entry]);
        check(JSON.stringify(value).length <= 2048, '怪诞碎片超出存储上限，请先整理记录或缩短描述');
        return value;
    }
    async function commit(name, viewer, entry) {
        const records = await fragments(name);
        if (!records.some((r) => r.id === entry.id)) {
            const pointer = await storage.read('梦的指针');
            const patch = {
                [path(name, fragmentKey)]: encode(records, entry),
                梦的指针: number(number(Number(pointer ?? 0)) + 1),
            };
            authorize(name, viewer);
            await ei.assign(patch, 'scope');
        }
        unfinished.delete(name);
        await commands.announceFragment(name, entry.description);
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
                return await commit(name, viewer, saved.entry);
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
            const entry = {
                id: crypto.randomUUID(),
                description: text.trim(),
                source: '渗透',
                active: true,
            };
            encode(await fragments(name), entry);
            authorize(name, viewer);
            await commands.setMoods(name, aliases, 2, true);
            unfinished.set(name, { viewer, entry, aliases: [...aliases] });
            await commit(name, viewer, entry);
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
