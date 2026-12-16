import { visibleNames } from './core/scope.mjs';
import {
    createStorage,
    progressDefaults,
    roomKeys,
    scopeKey,
    grants,
    fragmentKey,
    playerFragments,
    check,
    part,
    token,
    number,
    path,
    actorRecordKey,
    optionalValue,
    readList,
} from './core/storage.mjs';
import { createCommands } from './core/commands.mjs';
import { createInfiltration } from './core/infiltration.mjs';

// Import into the SDK frame entry after (or before) EI.ready.
export function moodAction(card, selected) {
    const picks = selected.map((a) => card?.moods.find((m) => m.别名 === a));
    if (picks.some((m) => ![0, 1, 3].includes(m?.state))) return null;
    const wind = [1, 3].includes(picks[0]?.state);
    return {
        wind,
        aliases: wind
            ? selected.slice(0, 1)
            : picks.filter((m) => m.state === 0).map((m) => m.别名),
    };
}

export async function createPanel(ei = window.EI) {
    await ei.ready;
    const storage = createStorage(ei);
    const { read, write, roleField, moodRows } = storage;
    const commands = createCommands(ei, actor, character, roleField);
    const { send, sendRoll, setMoods, announceFragment } = commands;
    if (ei.isGM) {
        const defaults = { ...progressDefaults, [scopeKey]: '', [grants]: [] };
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
    const deleted = new Map();
    let busy = false;
    const listeners = new Set();
    const changed = () => {
        for (const listener of listeners) listener();
    };
    const reset = () => {
        deleted.clear();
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
        return ei.isGM ? rendered : visibleNames({ pcs, rendered }, rule, all);
    }
    async function character(name = actor()) {
        return readCard(name, visibleActors);
    }
    async function previewCharacter(name) {
        return readCard(name, async () => {
            gm();
            const { pcs, npcs } = await rosterConfig();
            return [...pcs, ...npcs];
        });
    }
    async function readCard(name, allowed) {
        const viewer = ei.me;
        check((await allowed()).includes(name), '无权查看该角色');
        const privateNotes = viewer === name || (await canSeeAll());
        const [table, records, personal] = await Promise.all([
            moodRows(name),
            privateNotes ? fragments(name) : [],
            privateNotes ? fragments(name, playerFragments) : [],
        ]);
        const moods = await Promise.all(
            readList(table).map(async (row) => {
                const state = await roleField(path(name, row.别名));
                check(
                    [0, 1, 2, '0', '1', '2'].includes(state) ||
                        (row.区域 === 'pool' && [3, '3'].includes(state)),
                    '心境状态无效：' + row.别名,
                );
                return { ...row, state: Number(state) };
            }),
        );
        check(viewer === ei.me && (await allowed()).includes(name), '观看权限已改变');
        // Only ordinary pool wets count toward infiltration. Resurfaced moods can still dry.
        const wet = moods.filter((m) => m.区域 === 'pool' && m.state === 1).map((m) => m.别名);
        return {
            name,
            moods,
            fragments: [...records, ...personal],
            wet,
            infiltrationDue: wet.length >= 3,
        };
    }
    // Serialize local clicks.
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
        ...[...roomKeys, scopeKey].map((k) => ei.subscribe(k, changed, 'scope')),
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
        previewCharacter,
        async scopeSettings() {
            gm();
            return { ...(await rosterConfig()), overview: readList(await read(grants)) };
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
            commands.dispose();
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
        clearSelection() {
            actor();
            selected = [];
            changed();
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
        autoDry: (name = actor()) => commands.autoDry(name),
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
        ...createInfiltration({ ei, storage, commands, character, fragments }),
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
            return edit(async () => {
                const records = await fragments(name);
                const index = records.findIndex((item) => item.id === id);
                check(index >= 0, '碎片已移除');
                const [entry] = records.splice(index, 1);
                await write(path(name, fragmentKey), records);
                if (!deleted.has(name)) deleted.set(name, []);
                deleted.get(name).push({ entry, index });
            });
        },
        canUndoDelete(name) {
            return ei.isGM && Boolean(deleted.get(name)?.length);
        },
        undoDelete(name) {
            return edit(async () => {
                const history = deleted.get(name);
                check(history?.length, '没有可恢复的碎片');
                const { entry, index } = history.at(-1);
                const records = await fragments(name);
                if (!records.some((item) => item.id === entry.id)) {
                    records.splice(index, 0, entry);
                    await write(path(name, fragmentKey), records);
                }
                history.pop();
            });
        },
    };
}
