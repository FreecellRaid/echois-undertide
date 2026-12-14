// Import into the SDK frame entry after (or before) EI.ready.
const progressDefaults = { 梦境深度: 4, 梦的指针: 0 };
const roomKeys = Object.keys(progressDefaults);
const scopeKey = '潮汐角色范围';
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
// A top-level sandbox key can be created on first write without a parent table.
function actorRecordKey(actor, kind) {
    return kind + '_' + part(actor);
}
const fragmentKey = '潮汐怪诞碎片';
const playerFragments = '潮汐玩家碎片';
const requestKey = '潮汐渗透提议';
function optionalValue(value) {
    return value === '未知变量' || value === '??' ? undefined : value;
}
const readList = (value) => {
    value = optionalValue(value);
    if (value == null || value === '') return [];
    if (typeof value === 'string') value = JSON.parse(value);
    check(Array.isArray(value), '预期为列表，请检查房间数据');
    return value;
};

export function moodAction(card, selected) {
    const picks = selected.map((a) => card?.moods.find((m) => m.别名 === a));
    if (picks.some((m) => m?.state !== 0 && m?.state !== 1)) return null;
    const wind = picks[0]?.state === 1;
    return {
        wind,
        aliases: wind
            ? selected.slice(0, 1)
            : picks.filter((m) => m.state === 0).map((m) => m.别名),
    };
}

export async function createPanel(ei = window.EI) {
    await ei.ready;
    if (ei.isGM) {
        const defaults = { ...progressDefaults, [scopeKey]: '', [grants]: [], [pending]: '' };
        const missing = {};
        for (const [key, value] of Object.entries(defaults)) {
            // A declared variable may intentionally contain null or an empty string.
            if (Object.hasOwn(ei.localVariables ?? {}, key)) continue;
            if (optionalValue(await ei.read(key, 'scope')) == null) missing[key] = value;
        }
        if (Object.keys(missing).length) await ei.assign(missing, 'scope');
    }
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
    const read = async (key) => optionalValue(await ei.read(key, 'scope'));
    const write = (key, value) =>
        ei.assign(key, value && typeof value === 'object' ? JSON.stringify(value) : value, 'scope');
    async function readRecord(key) {
        const value = await read(key);
        return typeof value === 'string' && value ? JSON.parse(value) : value;
    }
    async function roleField(key) {
        const value = optionalValue(await ei.read(key));
        if (value != null || !ei.parse || /[{}$]/u.test(key)) return value;
        try {
            return optionalValue(await ei.parse('${' + key + '}'));
        } catch (e) {
            if (e.code === 'INVALID_PATH' || e.code === 'PARSE_ERROR') return undefined;
            throw e;
        }
    }
    async function moodRows(name) {
        const base = path(name, '心境表');
        const raw = await roleField(base);
        if (Array.isArray(raw)) return raw;
        if (
            typeof raw === 'string' &&
            raw.trim().startsWith('[') &&
            !raw.startsWith('[object Object]')
        )
            return readList(raw);
        const count = typeof raw === 'string' ? raw.split('[object Object]').length - 1 : 0;
        async function cellRow(i) {
            const prefix = base + '.' + i + '.';
            const region = await roleField(prefix + '区域');
            if (!region && !count) return null;
            check(['pool', 'growth'].includes(region), name + ' 心境表第 ' + i + ' 行区域无效');
            const [别名, 原句, 面向] = await Promise.all(
                ['别名', '原句', '面向'].map((k) => roleField(prefix + k)),
            );
            check(别名, name + ' 心境表第 ' + i + ' 行缺少别名');
            return { 区域: region, 别名, 原句, 面向 };
        }
        if (count) return Promise.all(Array.from({ length: count }, (_, i) => cellRow(i + 1)));
        const rows = [];
        for (let i = 1; i <= 18; i++) {
            const row = await cellRow(i);
            if (!row) break;
            rows.push(row);
        }
        if (!rows.length && raw) throw Error(name + ' 的心境表无法读取');
        return rows;
    }
    async function canSeeAll() {
        return ei.isGM || readList(await read(grants)).includes(ei.me);
    }
    async function rosterConfig() {
        const [roster, stored] = await Promise.all([ei.read('角色.玩家'), read(scopeKey)]);
        const config = (typeof stored === 'string' && stored ? JSON.parse(stored) : stored) || {
            room: null,
            viewers: [],
        };
        const pcs = Array.isArray(roster) ? roster : ei.now.players;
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
        return rendered.filter((n) => all || (rule ? rule.names.includes(n) : pcs.includes(n)));
    }
    async function character(name = actor()) {
        const viewer = ei.me;
        check((await visibleActors()).includes(name), '无权查看该角色');
        const privateNotes = viewer === name || (await canSeeAll());
        const [table, records, personal, request] = await Promise.all([
            moodRows(name),
            privateNotes ? fragments(name) : [],
            privateNotes ? fragments(name, playerFragments) : [],
            privateNotes ? readRecord(actorRecordKey(name, requestKey)) : null,
        ]);
        const moods = await Promise.all(
            readList(table).map(async (row) => {
                const state = await roleField(path(name, row.别名));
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
            fragments: [...records, ...personal],
            wet,
            infiltrationDue: wet.length >= 3,
        };
    }
    // EI.st and EI.msg share the same throttle. A failed notice must not retry the write.
    let nextNotice = 0;
    async function announceFragment(name, description) {
        const gmSender = ei.isGM;
        const delay = nextNotice - Date.now();
        if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
        try {
            check(
                gmSender === ei.isGM && (gmSender ? !/[%\r\n]/u.test(name) : name === ei.me),
                '发言角色已改变',
            );
            const text = description.trim().replace(/[\r\n]+/gu, ' ');
            ei.msg(
                (gmSender ? '%' + name + '%' : '') +
                    '【' +
                    name +
                    '】获得了怪诞碎片【' +
                    text +
                    '】',
            );
            nextNotice = Date.now() + 1100;
        } catch {
            ei.toast?.('碎片已提交，但公告未发送');
        }
    }
    function send(command) {
        const name = actor();
        check(name, '请先指定角色');
        check(!ei.isGM || !/[%\r\n]/u.test(name), '代骰名称无法用于指令');
        ei.msg((ei.isGM ? '%' + name + '%' : '') + command);
        nextNotice = Date.now() + 1100;
    }
    function sendRoll(aliases, modifier, extraWet) {
        check(Number.isSafeInteger(modifier), '骰数修正须为整数');
        const args = [...aliases];
        if (modifier) args.push('m' + modifier);
        if (extraWet) args.push('w' + token(extraWet));
        send(['.tide', ...args].join(' '));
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
        nextNotice = Date.now() + 1100;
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
    async function fragments(name, kind = fragmentKey) {
        const stored = await roleField(path(name, kind));
        // Carry the previous sandbox list forward on the first role-variable write.
        const rows = readList(stored ?? (await read(actorRecordKey(name, kind))));
        return rows.map(({ night, ...record }) => record);
    }
    const offs = [
        ei.subscribe('角色.玩家', changed),
        ...[...roomKeys, pending, scopeKey].map((k) => ei.subscribe(k, changed, 'scope')),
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
        cardOffs.push(ei.subscribe(actorRecordKey(name, requestKey), changed, 'scope'));
        const rows = await moodRows(name);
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
            'scope',
        ),
    );
    await watchCharacter();
    return {
        actor,
        visibleActors,
        async needsInfiltration(name) {
            const viewer = ei.me;
            check((await visibleActors()).includes(name), '无权查看该角色');
            const pool = readList(await moodRows(name)).filter((row) => row.区域 === 'pool');
            const states = await Promise.all(pool.map((row) => roleField(path(name, row.别名))));
            return (
                viewer === ei.me &&
                states.filter((state) => state === 1 || state === '1').length >= 3
            );
        },
        async scopeSettings() {
            gm();
            return rosterConfig();
        },
        setScope(viewer, names) {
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
                    config.viewers = config.viewers.filter((r) => r.viewer !== viewer);
                    if (names !== null) config.viewers.push({ viewer, names });
                }
                await write(scopeKey, JSON.stringify(config));
                changed();
            });
        },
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
            part(name);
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
            sendRoll(selected, modifier, extraWet);
        },
        actOnSelection(card, modifier = 0) {
            const name = actor();
            check(name && name === card?.name, '请确认当前角色');
            const action = moodAction(card, selected);
            check(action, '请取消已失效的心境');
            if (action.wind) send('.wind ' + token(action.aliases[0]));
            else sendRoll(action.aliases, action.aliases.length ? modifier : 0);
            selected = selected.filter((a) => !action.aliases.includes(a));
            changed();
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
        async addPersonalFragment(name, description) {
            check(name === ei.me && !ei.isGM && description.trim(), '请为自己的角色填写碎片');
            const key = path(name, playerFragments);
            const records = await fragments(name, playerFragments);
            check(name === ei.me, '观看角色已改变');
            await write(key, [
                ...records,
                {
                    id: crypto.randomUUID(),
                    description: description.trim(),
                    active: true,
                    source: '玩家',
                },
            ]);
            await announceFragment(name, description);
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
                number(value);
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
                    ...previous,
                    description: record.description,
                    source: record.source ?? previous?.source ?? '手动',
                    active: record.active ?? previous?.active ?? true,
                    id,
                };
                await write(path(name, fragmentKey), [
                    ...records.filter((r) => r.id !== id),
                    entry,
                ]);
                if (!record.id) await announceFragment(name, entry.description);
                return id;
            });
        },
        removeFragment(name, id) {
            return edit(async () =>
                write(
                    path(name, fragmentKey),
                    (await fragments(name)).filter((r) => r.id !== id),
                ),
            );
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
                const { moods } = await character(event.name);
                const remaining = event.aliases.filter(
                    (a) => !moods.some((m) => m.别名 === a && m.state === 2),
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
