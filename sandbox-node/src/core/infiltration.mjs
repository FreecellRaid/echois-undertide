import {
    pending,
    requestKey,
    fragmentKey,
    check,
    number,
    path,
    actorRecordKey,
} from './storage.mjs';

export function createInfiltration({
    ei,
    storage,
    commands,
    visibleActors,
    canSeeAll,
    character,
    fragments,
    edit,
}) {
    const { read, write, readRecord } = storage;
    const { setMoods, announceFragment } = commands;
    return {
        async requestInfiltration(name, aliases, description = '') {
            check(name === ei.me && !ei.isGM, '只能发起自己的渗透');
            const card = await character(name);
            check(
                aliases.length === 3 &&
                    new Set(aliases).size === 3 &&
                    aliases.every((a) => card.wet.includes(a)),
                '请选择三个潮汐池湿格',
            );
            check(name === ei.me, '观看角色已改变');
            await write(actorRecordKey(name, requestKey), {
                aliases,
                description: description.trim(),
                id: crypto.randomUUID(),
            });
            if (description.trim()) await announceFragment(name, description);
        },
        async infiltration() {
            const event = await readRecord(pending);
            if (!event || !(await visibleActors()).includes(event.name)) return null;
            if (event.name !== ei.me && !(await canSeeAll())) return null;
            return event;
        },
        beginInfiltration(name, aliases, description = '', requestId) {
            return edit(async () => {
                check(!(await readRecord(pending)), '请先处理当前渗透');
                const { wet, request } = await character(name);
                if (requestId)
                    check(
                        request?.id === requestId &&
                            request.description === description &&
                            JSON.stringify(request.aliases) === JSON.stringify(aliases),
                        '渗透提议已改变',
                    );
                check(
                    aliases.length === 3 &&
                        new Set(aliases).size === 3 &&
                        aliases.every((a) => wet.includes(a)),
                    '请选择三个潮汐池湿格',
                );
                const event = {
                    id: crypto.randomUUID(),
                    name,
                    aliases,
                    description: description.trim(),
                    submittedByPlayer: Boolean(requestId),
                    phase: '叙事中',
                };
                await write(pending, event);
                if (
                    request &&
                    (await readRecord(actorRecordKey(name, requestKey)))?.id === request.id
                )
                    await write(actorRecordKey(name, requestKey), null);
                return event.id;
            });
        },
        cancelInfiltration(id) {
            return edit(async () => {
                check((await readRecord(pending))?.id === id, '渗透已改变');
                await write(pending, null);
            });
        },
        finishInfiltration(id, { description, pointerDelta = 1 } = {}) {
            return edit(async () => {
                let event = await readRecord(pending);
                check(event && event.id === id, '渗透已结束或已替换');
                if (event.phase === '叙事中') {
                    const { wet } = await character(event.name);
                    check(
                        event.aliases.every((a) => wet.includes(a)),
                        '湿格已改变，请重新选择',
                    );
                    check(
                        typeof description === 'string' && description.trim(),
                        '请记录玩家描述的怪诞',
                    );
                    check(Number.isSafeInteger(pointerDelta), '指针调整须为整数');
                    event = {
                        ...event,
                        phase: '结算中',
                        description,
                        pointerDelta,
                    };
                    await write(pending, event);
                }
                // Absolute mood states and a stable fragment ID make an interrupted settlement retryable.
                const { moods, wet } = await character(event.name);
                const remaining = event.aliases.filter(
                    (a) => !moods.some((m) => m.别名 === a && m.state === 2),
                );
                check(
                    remaining.every((a) => wet.includes(a)),
                    '湿格已改变，请核对渗透记录',
                );
                if (remaining.length) await setMoods(event.name, remaining, 2);
                const records = await fragments(event.name);
                if (!records.some((r) => r.id === id)) {
                    await write(path(event.name, fragmentKey), [
                        ...records,
                        {
                            id,
                            description: event.description,
                            source: '渗透',
                            active: true,
                        },
                    ]);
                }
                const patch = { [pending]: null };
                if (event.pointerDelta)
                    patch['梦的指针'] = number(number(await read('梦的指针')) + event.pointerDelta);
                await ei.assign(patch, 'scope');
                if (!event.submittedByPlayer) await announceFragment(event.name, event.description);
            });
        },
    };
}
