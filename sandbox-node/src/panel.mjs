// Import into the SDK frame entry after (or before) EI.ready.
const roomKeys = ['夜次', '场景类型', '梦境深度', '梦的指针', '节拍'];
const grants = '潮汐全览角色';
const pending = '潮汐当前渗透';

function check(value, message) {
    if (!value) throw new Error(message);
}
function part(name) {
    check(
        typeof name === 'string' && name.trim() && !/[.\r\n]/u.test(name),
        '名称无法用于 EI 路径',
    );
    return name;
}
function token(name) {
    check(
        typeof name === 'string' && /^[\p{L}\p{M}\p{N}_]+$/u.test(name),
        '该别名无法安全用于平台指令',
    );
    return name;
}
function number(value, min = 0) {
    check(Number.isSafeInteger(value) && value >= min, '数值超出范围');
    return value;
}
function path(actor, key) {
    return '角色.' + part(actor) + '.' + part(key);
}
const fragmentKey = '潮汐怪诞碎片';
const playerFragments = '潮汐玩家碎片';
const requestKey = '潮汐渗透提议';
const readList = (value) => {
    if (value == null || value === '') return [];
    if (typeof value === 'string') value = JSON.parse(value);
    check(Array.isArray(value), '预期为列表，请检查房间数据');
    return value;
};

export async function createPanel(ei = window.EI) {
    await ei.ready;
    let target = null;
    let identity = ei.me;
    let selected = [];
    let busy = false;
    const listeners = new Set();
    const changed = () => {
        for (const listener of listeners) listener();
    };
    const reset = () => {
        identity = ei.me;
        selected = [];
        target = null;
        changed();
    };
    function actor() {
        if (identity !== ei.me) reset();
        return ei.isGM ? target : ei.me;
    }
    function gm() {
        check(ei.isGM, '此操作需要 DK');
    }
    const read = (key) => ei.read(key, 'db');
    const write = (key, value) => ei.assign(key, value, 'db');
    async function canSeeAll() {
        return ei.isGM || readList(await read(grants)).includes(ei.me);
    }
    async function visibleActors() {
        const viewer = ei.me;
        const all = await canSeeAll();
        const roster = all ? ((await ei.read('角色.玩家')) ?? ei.now.players) : [viewer];
        check(viewer === ei.me, '观看角色已切换');
        return [...readList(roster)];
    }
    async function character(name = actor()) {
        const viewer = ei.me;
        check((await visibleActors()).includes(name), '无权查看该角色');
        const [table, records, personal, request] = await Promise.all([
            ei.read(path(name, '心境表')),
            ei.read(path(name, fragmentKey)),
            ei.read(path(name, playerFragments)),
            ei.read(path(name, requestKey)),
        ]);
        const moods = await Promise.all(
            readList(table).map(async (row) => {
                const state = await ei.read(path(name, row.别名));
                check([0, 1, 2, '0', '1', '2'].includes(state), '心境状态无效：' + row.别名);
                return { ...row, state: Number(state) };
            }),
        );
        check(viewer === ei.me && (await visibleActors()).includes(name), '观看权限已改变');
        const wet = moods.filter((m) => m.区域 === 'pool' && m.state === 1).map((m) => m.别名);
        return {
            name,
            moods,
            request,
            fragments: [...readList(records), ...readList(personal)],
            wet,
            infiltrationDue: wet.length >= 3,
        };
    }
    function send(command) {
        const name = actor();
        check(name, '请先指定角色');
        check(!ei.isGM || !/[%\r\n]/u.test(name), '代骰名称无法用于指令');
        ei.msg((ei.isGM ? '%' + name + '%' : '') + command);
    }
    async function setMoods(name, aliases, state) {
        check(ei.isGM || name === ei.me, '只能修改自己的角色');
        check([0, 1, 2].includes(state), '未知心境状态');
        const card = await character(name);
        check(
            aliases.length && aliases.every((a) => card.moods.some((m) => m.别名 === a)),
            '心境不存在',
        );
        const expression = aliases.map((a) => token(a) + '=' + state).join(',');
        check(expression.length <= 200, '平台单次属性写入过长');
        check(ei.isGM || name === ei.me, '观看角色已改变');
        await ei.st(name, expression);
    }
    // DK is the sole writer for records and room progression. Serialize local clicks.
    async function edit(action) {
        gm();
        check(!busy, '上一项操作仍在进行');
        busy = true;
        try {
            return await action();
        } finally {
            busy = false;
        }
    }
    async function fragments(name) {
        return readList(await ei.read(path(name, fragmentKey)));
    }
    const offs = [
        ei.subscribe('角色.玩家', changed),
        ...[...roomKeys, pending].map((k) => ei.subscribe(k, changed, 'db')),
    ];
    let cardOffs = [];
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
        const bind = (key, cb) => cardOffs.push(ei.subscribe(path(name, key), cb));
        const refresh = () => {
            void watchCharacter(name).catch(changed);
            changed();
        };
        bind('心境表', refresh);
        bind(fragmentKey, changed);
        bind(playerFragments, changed);
        bind(requestKey, changed);
        const rows = readList(await ei.read(path(name, '心境表')));
        if (generation !== generationAtStart) return;
        for (const key of new Set(rows.map((r) => r.别名))) bind(key, changed);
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
            'db',
        ),
    );
    await watchCharacter();
    return {
        actor,
        visibleActors,
        character,
        watchCharacter,
        onChange(fn) {
            listeners.add(fn);
            return () => listeners.delete(fn);
        },
        dispose() {
            clearCard();
            offs.forEach((off) => off());
            listeners.clear();
        },
        selectTarget(name) {
            gm();
            check(ei.now.players.includes(name), '未找到玩家角色');
            actor();
            target = name;
            selected = [];
            follow();
            changed();
        },
        get selection() {
            actor();
            return [...selected];
        },
        toggleMood(alias) {
            check(actor(), '请先选择角色');
            token(alias);
            if (selected.includes(alias)) selected = selected.filter((a) => a !== alias);
            else {
                check(selected.length < 3, '最多选择三个心境');
                selected.push(alias);
            }
            changed();
        },
        roll({ modifier = 0, extraWet } = {}) {
            actor();
            check(Number.isSafeInteger(modifier), '骰数修正须为整数');
            const args = [...selected];
            if (modifier) args.push('m' + modifier);
            if (extraWet) args.push('w' + token(extraWet));
            send(['.tide', ...args].join(' '));
        },
        wind(alias) {
            send('.wind ' + token(alias));
        },
        dry(sunk = false) {
            send(sunk ? '.dry sunk' : '.dry');
        },
        setMoods,
        async overview() {
            const viewer = ei.me;
            const names = await visibleActors();
            const cards = await Promise.all(names.map((name) => character(name)));
            const allowed = await visibleActors();
            check(viewer === ei.me && names.every((n) => allowed.includes(n)), '观看权限已改变');
            return cards;
        },
        async progress() {
            const [depth, pointer] = await Promise.all([read('梦境深度'), read('梦的指针')]);
            return { 梦境深度: depth, 梦的指针: pointer };
        },
        async requestInfiltration(name, aliases) {
            check(name === ei.me && !ei.isGM, '只能发起自己的渗透');
            const card = await character(name);
            check(
                aliases.length === 3 &&
                    new Set(aliases).size === 3 &&
                    aliases.every((a) => card.wet.includes(a)),
                '请选择三个潮汐池湿格',
            );
            check(name === ei.me, '观看角色已改变');
            await ei.assign(path(name, requestKey), { aliases, id: crypto.randomUUID() });
        },
        async addPersonalFragment(name, description) {
            check(name === ei.me && !ei.isGM && description.trim(), '请为自己的角色填写碎片');
            const key = path(name, playerFragments);
            const records = readList(await ei.read(key));
            const night = await read('夜次');
            check(name === ei.me, '观看角色已改变');
            await ei.assign(key, [
                ...records,
                {
                    id: crypto.randomUUID(),
                    description: description.trim(),
                    night,
                    active: true,
                    source: '玩家',
                },
            ]);
        },
        async room() {
            check(await canSeeAll(), '全桌进度仅对 DK 和获授权者可见');
            return Object.fromEntries(
                await Promise.all(roomKeys.map(async (k) => [k, await read(k)])),
            );
        },
        setRoom(key, value) {
            return edit(() => {
                check(roomKeys.includes(key), '未知房间字段');
                if (['夜次', '梦境深度', '梦的指针'].includes(key)) number(value);
                else check(typeof value === 'string' && value.trim(), '请输入场景或节拍');
                return write(key, value);
            });
        },
        pointerSuggestion(reason) {
            const steps = { 检定大失败: 1, 拒绝判定: 1, 渗透: 1, 狂想大失败: 2 };
            check(Object.hasOwn(steps, reason), '未知指针联动');
            return { delta: steps[reason], beat: reason === '狂想大失败' ? '倒灌' : null };
        },
        advancePointer(delta = 1) {
            return edit(async () => {
                check(Number.isSafeInteger(delta), '指针调整须为整数');
                return write('梦的指针', number(number(await read('梦的指针')) + delta));
            });
        },
        grantView(name, enabled) {
            return edit(async () => {
                const list = new Set(readList(await read(grants)));
                if (enabled) {
                    check(ei.now.players.includes(name), '未找到玩家角色');
                    list.add(name);
                } else list.delete(name);
                await write(grants, [...list]);
            });
        },
        saveFragment(name, record) {
            return edit(async () => {
                check(
                    record && typeof record.description === 'string' && record.description.trim(),
                    '请填写碎片描述',
                );
                const records = await fragments(name);
                const id = record.id ?? crypto.randomUUID();
                const previous = records.find((r) => r.id === id);
                const entry = {
                    night: await read('夜次'),
                    source: '手动',
                    active: true,
                    ...previous,
                    ...record,
                    id,
                };
                await ei.assign(path(name, fragmentKey), [
                    ...records.filter((r) => r.id !== id),
                    entry,
                ]);
                return id;
            });
        },
        removeFragment(name, id) {
            return edit(async () =>
                ei.assign(
                    path(name, fragmentKey),
                    (await fragments(name)).filter((r) => r.id !== id),
                ),
            );
        },
        async infiltration() {
            const event = await read(pending);
            return event && (await visibleActors()).includes(event.name) ? event : null;
        },
        beginInfiltration(name, aliases) {
            return edit(async () => {
                check(!(await read(pending)), '请先处理当前渗透');
                const { wet } = await character(name);
                check(
                    aliases.length === 3 &&
                        new Set(aliases).size === 3 &&
                        aliases.every((a) => wet.includes(a)),
                    '请选择三个潮汐池湿格',
                );
                const event = { id: crypto.randomUUID(), name, aliases, phase: '叙事中' };
                await write(pending, event);
                if (await ei.read(path(name, requestKey)))
                    await ei.assign(path(name, requestKey), null);
                return event.id;
            });
        },
        cancelInfiltration(id) {
            return edit(async () => {
                check((await read(pending))?.id === id, '渗透已改变');
                await write(pending, null);
            });
        },
        finishInfiltration(id, { description, pointerDelta = 1 } = {}) {
            return edit(async () => {
                let event = await read(pending);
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
                        night: await read('夜次'),
                    };
                    await write(pending, event);
                }
                // Absolute mood states and a stable fragment ID make an interrupted settlement retryable.
                const { moods } = await character(event.name);
                const remaining = event.aliases.filter(
                    (a) => !moods.some((m) => m.别名 === a && m.state === 2),
                );
                if (remaining.length) await setMoods(event.name, remaining, 2);
                const records = await fragments(event.name);
                if (!records.some((r) => r.id === id)) {
                    await ei.assign(path(event.name, fragmentKey), [
                        ...records,
                        {
                            id,
                            description: event.description,
                            night: event.night,
                            source: '渗透',
                            active: true,
                        },
                    ]);
                }
                const patch = { [pending]: null };
                if (event.pointerDelta)
                    patch['梦的指针'] = number(number(await read('梦的指针')) + event.pointerDelta);
                await ei.assign(patch, 'db');
            });
        },
    };
}
