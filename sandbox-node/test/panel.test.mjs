import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPanel } from '../src/panel.ts';

import { fixture } from './fixture.mjs';

test('观看者自骰、授权只读、DK 代骰', async () => {
    const { ei, messages } = fixture();
    const panel = await createPanel(ei);
    panel.toggleMood('一');
    panel.roll();
    ei.me = '乙';
    panel.roll();
    assert.equal((await panel.character('甲')).name, '甲');
    ei.me = 'GM';
    panel.selectTarget('乙');
    panel.roll();
    await panel.setScope('乙', ['甲', '乙']);
    ei.me = '乙';
    assert.equal((await panel.overview()).length, 2);
    await assert.rejects(panel.setScope('甲', ['甲', '乙']));
    assert.deepEqual(messages, ['.tide 一', '.tide', '%乙%.tide']);
    panel.dispose();
});
test('渗透结算中断可续做，成长圈、其他角色不受影响', async () => {
    const { data, ei, messages } = fixture();
    ei.me = 'GM';
    const panel = await createPanel(ei);
    const aliases = ['一', '二', '三'];
    await assert.rejects(panel.settleInfiltration('甲', ['一', '二', '四'], '雨'));
    assert.equal((await panel.character('甲')).wet.length, 3);
    const assign = ei.assign;
    ei.assign = async (k, v) => {
        if (typeof k === 'object') throw Error('RATE_LIMITED');
        await assign(k, v);
    };
    await assert.rejects(panel.settleInfiltration('甲', aliases, '逆流的雨'), /RATE_LIMITED/);
    ei.assign = assign;
    assert.deepEqual(messages, []);
    await panel.retryInfiltration('甲');
    assert.deepEqual(messages, ['%甲%【甲】获得了怪诞碎片【逆流的雨】']);
    const card = await panel.character('甲');
    assert.deepEqual(
        card.moods.map((m) => m.state),
        [2, 2, 2, 1],
    );
    assert.equal(card.fragments.length, 1);
    assert.equal((await panel.character('乙')).fragments.length, 0);
    assert.equal(data.get('梦的指针'), 3);
    await assert.rejects(panel.retryInfiltration('甲'));
    await panel.advancePointer(-1);
    assert.equal(data.get('梦的指针'), 2);
    panel.dispose();
});
test('DK 可手动修正、重置授权、直接结算渗透', async () => {
    const { ei } = fixture();
    ei.me = 'GM';
    const panel = await createPanel(ei);
    await panel.setRoom('dreamPointer', 5);
    const fragment = await panel.saveFragment('乙', { description: '雨' });
    await panel.saveFragment('乙', { index: fragment, original: '雨', description: '灰色的雨' });
    const [entry] = (await panel.character('乙')).fragments;
    assert.equal(entry.description, '灰色的雨');
    await panel.removeFragment('乙', entry);
    const aliases = ['一', '二', '三'];
    await panel.settleInfiltration('甲', aliases, '倒流的河');
    assert.equal((await panel.room()).dreamPointer, 6);
    await panel.setMoods('甲', aliases, 0);
    assert.deepEqual((await panel.character('甲')).wet, []);
    await panel.setScope('甲', ['甲', '乙']);
    await panel.setScope('甲', null);
    ei.me = '甲';
    await assert.rejects(panel.room());
    assert.equal((await panel.character('乙')).name, '乙');
    await assert.rejects(panel.setMoods('乙', ['一'], 2));
    panel.dispose();
});
test('PL 可记录自己的碎片并自行结算渗透', async () => {
    const { ei } = fixture();
    const panel = await createPanel(ei);
    await panel.saveFragment('甲', { description: '倒流的雨' });
    await assert.rejects(panel.saveFragment('乙', { description: '门' }));
    const aliases = ['一', '二', '三'];
    await assert.rejects(panel.settleInfiltration('乙', aliases, '越权'));
    await panel.settleInfiltration('甲', aliases, '雨');
    ei.me = 'GM';
    const card = await panel.character('甲');
    assert.deepEqual(
        card.fragments.map((f) => f.description),
        ['倒流的雨', '雨'],
    );
    assert.equal(card.infiltrationDue, false);
    assert.equal((await panel.character('乙')).fragments.length, 0);
    panel.dispose();
});
test('房间名单和每位观看者的授权取交集，自动模式跟随新增 PC', async () => {
    const { ei, data } = fixture();
    ei.now.npcs = ['向导'];
    const panel = await createPanel(ei);
    assert.deepEqual(await panel.visibleActors(), ['甲', '乙']);
    await assert.rejects(panel.setScope(null, []));
    ei.me = 'GM';
    await panel.setScope(null, ['甲', '乙', '向导']);
    await panel.setScope('甲', ['乙', '向导']);
    ei.me = '甲';
    assert.deepEqual(await panel.visibleActors(), ['乙', '向导']);
    ei.me = '乙';
    assert.deepEqual(await panel.visibleActors(), ['甲', '乙']);
    ei.me = 'GM';
    await panel.setScope(null, null);
    await panel.setScope('甲', null);
    data.set('角色.玩家', ['甲', '乙', '丙']);
    ei.me = '甲';
    assert.deepEqual(await panel.visibleActors(), ['甲', '乙', '丙']);
    panel.dispose();
});
test('DK 初始化只补缺项，重复打开和 PL 打开不写入', async () => {
    const { ei, data } = fixture();
    data.set('潮汐当前渗透', null);
    ei.localVariables = Object.fromEntries(data);
    ei.globalVariables = { dreamDepth: 99 };
    const writes = [];
    const assign = ei.assign;
    ei.assign = async (patch, scope) => {
        writes.push({ patch, scope });
        await assign(patch, scope);
    };
    (await createPanel(ei)).dispose();
    assert.equal(writes.length, 0);
    ei.me = 'GM';
    (await createPanel(ei)).dispose();
    assert.deepEqual(writes, [
        {
            scope: 'scope',
            patch: {
                梦境深度: 4,
                角色可见范围: { 头像栏: null, 个人名单: {} },
            },
        },
    ]);
    (await createPanel(ei)).dispose();
    assert.equal(writes.length, 1);
    assert.equal(data.get('梦的指针'), 2);
});
test('真实宿主的未知变量文本和已解码的范围对象', async () => {
    const { ei, data } = fixture();
    ei.read = async (key) => (data.has(key) ? data.get(key) : '未知变量');
    const panel = await createPanel(ei);
    assert.deepEqual(await panel.visibleActors(), ['甲', '乙']);
    assert.deepEqual((await panel.character('甲')).fragments, []);
    data.set('角色可见范围', { 头像栏: ['乙'], 个人名单: {} });
    assert.deepEqual(await panel.visibleActors(), ['乙']);
    panel.dispose();
});
test('风干和晾干按观看者自发，DK 指定角色代发', async () => {
    const { ei, messages } = fixture();
    const panel = await createPanel(ei);
    panel.wind('四');
    panel.dry();
    ei.me = 'GM';
    panel.selectTarget('乙');
    panel.wind('一');
    panel.dry();
    panel.dry(true);
    assert.deepEqual(messages, ['.wind 四', '.dry', '%乙%.wind 一', '%乙%.dry', '%乙%.dry sunk']);
    panel.dispose();
});
test('本人和 DK 共用原生单列表，重复描述独立编辑、删除与撤销', async () => {
    const { ei, data } = fixture();
    const panel = await createPanel(ei);
    const key = '角色.甲.怪诞碎片';
    await panel.saveFragment('甲', { description: '雨' });
    await panel.saveFragment('甲', { index: 0, original: '雨', description: '雾' });
    assert.deepEqual(data.get(key), [{ 描述: '雾' }]);
    await panel.removeFragment('甲', { index: 0, description: '雾' });
    assert.deepEqual(data.get(key), []);
    assert.ok(panel.canUndoDelete('甲'));
    ei.me = '乙';
    assert.equal(panel.canUndoDelete('甲'), false);
    await assert.rejects(panel.undoDelete('甲'));
    ei.me = '甲';
    await panel.undoDelete('甲');
    assert.deepEqual(data.get(key), [{ 描述: '雾' }]);
    await panel.saveFragment('甲', { index: 0, original: '雾', description: '雨' });
    ei.me = 'GM';
    await panel.saveFragment('甲', { description: '雨' });
    assert.deepEqual(data.get(key), [{ 描述: '雨' }, { 描述: '雨' }]);
    await panel.removeFragment('甲', { index: 0, description: '雨' });
    await panel.undoDelete('甲');
    assert.deepEqual(data.get(key), [{ 描述: '雨' }, { 描述: '雨' }]);
    data.get(key)[1].note = '保留';
    await panel.saveFragment('甲', { index: 1, original: '雨', description: '雪' });
    assert.deepEqual(data.get(key), [{ 描述: '雨' }, { 描述: '雪', note: '保留' }]);
    await assert.rejects(panel.removeFragment('甲', { index: 1, description: '雨' }), /变动/);
    for (const key of ['夜次', '场景类型', '节拍']) await assert.rejects(panel.setRoom(key, 1));
    panel.dispose();
});
test('角色表格返回占位串时拒绝写入，不再按单元格拼表', async () => {
    const { ei, data } = fixture();
    const key = '角色.甲.怪诞碎片';
    data.set(key, '[object Object]');
    const panel = await createPanel(ei);
    await assert.rejects(panel.saveFragment('甲', { description: '雨' }), /预期为列表/);
    assert.equal(data.get(key), '[object Object]');
    data.delete(key);
    data.set('角色.甲.心境表', '[object Object]');
    await assert.rejects(panel.character(), /请检查角色的心境表/);
    panel.dispose();
});
test('房间 NPC 读取整张心境表，缺少碎片时返回双问号', async () => {
    const { ei, data } = fixture();
    ei.me = 'GM';
    ei.now = { players: [], npcs: ['测试游离者1', '测试游离者2'] };
    data.set('角色.玩家', []);
    data.set('角色可见范围', { 头像栏: ei.now.npcs, 个人名单: {} });
    ei.read = async (key) => data.get(key) ?? '??';
    for (const name of ei.now.npcs) {
        data.set('角色.' + name + '.心境表', [
            { 简称: '潮', 心境: '潮水', 区域: '潮汐池', 面向: '亮面', 状态: '正常' },
        ]);
        data.set('角色.' + name + '.渗透豁免', '');
    }
    const panel = await createPanel(ei);
    for (const name of await panel.visibleActors()) {
        const card = await panel.character(name);
        assert.deepEqual(card.fragments, []);
        assert.equal(card.moods[0].state, 0);
        assert.equal(card.moods[0].text, '潮水');
    }
    panel.dispose();
});
test('硬撑、普通检定和单格风干互斥，失效或混选时不发送指令', async () => {
    const { ei, data, messages } = fixture();
    const rows = data.get('角色.甲.心境表');
    rows[0].状态 = rows[2].状态 = '正常';
    const panel = await createPanel(ei);
    const card = await panel.character();
    panel.actOnSelection(card, 2);
    for (const alias of ['三', '一']) panel.toggleMood(alias);
    panel.actOnSelection(card, 2);
    assert.deepEqual(panel.selection, []);
    panel.toggleMood('四');
    panel.actOnSelection(card);
    ei.me = 'GM';
    panel.selectTarget('甲');
    panel.toggleMood('二');
    panel.actOnSelection(card);
    for (const aliases of [['二', '四'], ['三', '二'], ['二', '一']]) {
        for (const alias of aliases) panel.toggleMood(alias);
        assert.throws(() => panel.actOnSelection(card), /已失效/);
        assert.deepEqual(panel.selection, aliases);
        panel.clearSelection();
    }
    panel.toggleMood('一');
    rows[0].状态 = '沉底';
    const updated = await panel.character();
    assert.throws(() => panel.actOnSelection(updated));
    assert.deepEqual(messages, ['.tide', '.tide 三 一 m2', '.wind 四', '%甲%.wind 二']);
    panel.dispose();
});
test('旧事件不阻塞，PL 双击只写一次心境、碎片与指针批次', async () => {
    const { ei, data, messages } = fixture();
    data.set('潮汐当前渗透', JSON.stringify({ name: '乙' }));
    data.set('潮汐渗透提议_甲', '旧数据');
    data.set('梦的指针', '2');
    const calls = [];
    for (const key of ['assign']) {
        const original = ei[key];
        ei[key] = (...args) => {
            calls.push([key, ...args]);
            return original(...args);
        };
    }
    const panel = await createPanel(ei);
    const aliases = ['三', '一', '二'];
    await assert.rejects(panel.settleInfiltration('甲', aliases, ' '));
    await assert.rejects(panel.settleInfiltration('甲', ['一', '一', '二'], '雨'));
    await assert.rejects(panel.settleInfiltration('甲', aliases, '水'.repeat(2100)));
    assert.deepEqual(calls, []);
    const job = panel.settleInfiltration('甲', aliases, '雨');
    await assert.rejects(panel.settleInfiltration('甲', aliases, '雨'), /正在结算/);
    await job;
    await assert.rejects(panel.settleInfiltration('甲', aliases, '雨'), /重新选择/);
    assert.deepEqual(
        calls.map((c) => c[0]),
        ['assign'],
    );
    assert.deepEqual(calls[0][1]['角色.甲.怪诞碎片'], [{ 描述: '雨' }]);
    assert.deepEqual(Object.keys(calls[0][1]), [
        '角色.甲.心境表.三.状态',
        '角色.甲.心境表.一.状态',
        '角色.甲.心境表.二.状态',
        '角色.甲.怪诞碎片',
        '梦的指针',
    ]);
    assert.equal(data.get('梦的指针'), 3);
    assert.deepEqual(messages, ['【甲】获得了怪诞碎片【雨】']);
    assert.equal((await panel.character()).fragments.length, 1);
    panel.dispose();
});

test('批次已写入但回执丢失时，补记不重复推进指针或沉底', async () => {
    const { ei, data, messages } = fixture();
    const panel = await createPanel(ei);
    data.set('角色.甲.怪诞碎片', [{ 描述: '海' }]);
    const assign = ei.assign;
    ei.assign = async (...args) => {
        await assign(...args);
        throw Error('断线');
    };
    await assert.rejects(panel.settleInfiltration('甲', ['一', '二', '三'], '海'), /断线/);
    assert.ok(panel.needsFragmentRetry('甲'));
    ei.assign = async () => {
        throw Error('不应重复沉底');
    };
    await panel.retryInfiltration('甲');
    assert.equal(panel.needsFragmentRetry('甲'), false);
    assert.equal(data.get('梦的指针'), 3);
    assert.deepEqual(data.get('角色.甲.怪诞碎片'), [{ 描述: '海' }, { 描述: '海' }]);
    assert.equal(messages.length, 1);
    panel.dispose();
});

test('手动新增碎片按提交身份公告，修改、删除和写入失败均不公告', async () => {
    const { ei, messages } = fixture();
    const panel = await createPanel(ei);
    await panel.saveFragment('甲', { description: '雾' });
    ei.me = 'GM';
    const index = await panel.saveFragment('乙', { description: '沉船' });
    await panel.saveFragment('乙', { index, original: '沉船', description: '船' });
    await panel.removeFragment('乙', { index, description: '船' });
    ei.assign = async () => {
        throw Error('失败');
    };
    await assert.rejects(panel.saveFragment('乙', { description: '雨' }));
    assert.deepEqual(messages, ['【甲】获得了怪诞碎片【雾】', '%乙%【乙】获得了怪诞碎片【沉船】']);
    panel.dispose();
});
test('头像仅检查可见角色的潮汐池，不取碎片或逐格属性', async () => {
    const { ei, data } = fixture();
    const panel = await createPanel(ei);
    const read = ei.read;
    ei.read = async (key) => {
        assert.doesNotMatch(key, /怪诞碎片|角色.乙.四/);
        return read(key);
    };
    assert.equal(await panel.needsInfiltration('乙'), true);
    data.get('角色.乙.心境表')[0].状态 = '沉底';
    assert.equal(await panel.needsInfiltration('乙'), false);
    await assert.rejects(panel.needsInfiltration('丙'));
    panel.dispose();
});

test('DK 晾干跳过空阶段，等待期间切换目标不会向新角色发指令', async () => {
    const { ei, data, messages } = fixture();
    ei.me = 'GM';
    for (const row of data.get('角色.乙.心境表').slice(0, 3)) row.状态 = '沉底';
    const panel = await createPanel(ei);
    panel.selectTarget('乙');
    ei.msg = (msg) => {
        messages.push(msg);
        panel.selectTarget('甲');
    };
    await assert.rejects(panel.autoDry(), /角色已切换/);
    assert.deepEqual(messages, ['%乙%.dry']);
    panel.dispose();
});

test('明确名单固定，默认名单跟随 PC，空授权与未设置不同', async () => {
    const { ei, data } = fixture();
    ei.now.npcs = ['向导'];
    ei.me = 'GM';
    const panel = await createPanel(ei);
    await panel.setScope(null, ['甲', '乙', '向导']);
    const { rendered } = await panel.scopeSettings();
    await panel.setScope('甲', rendered);
    assert.deepEqual(data.get('角色可见范围'), { 头像栏: rendered, 个人名单: { 甲: rendered } });
    data.set('角色.玩家', ['甲', '乙', '丙']);
    await panel.setScope(null, [...rendered, '丙']);
    ei.me = '甲';
    assert.deepEqual(await panel.visibleActors(), rendered);
    await assert.rejects(panel.previewCharacter('丙'), /DK/);
    ei.me = '乙';
    assert.deepEqual(await panel.visibleActors(), ['甲', '乙', '丙']);
    ei.me = 'GM';
    await panel.setScope('甲', []);
    ei.me = '甲';
    assert.deepEqual(await panel.visibleActors(), []);
    ei.me = 'GM';
    await panel.setScope('甲', null);
    assert.deepEqual(data.get('角色可见范围').个人名单, {});
    panel.dispose();
});

test('查看心境即可读碎片，撤回名单即失效，不能替他人操作', async () => {
    const { ei, data } = fixture();
    data.set('角色.乙.怪诞碎片', [{ 描述: '雨' }]);
    const panel = await createPanel(ei);
    assert.equal((await panel.character('乙')).fragments[0].description, '雨');
    const scope = { 头像栏: null, 个人名单: { 甲: ['乙'] } };
    data.set('角色可见范围', scope);
    const [card] = await panel.overview();
    assert.equal(card.fragments[0].description, '雨');
    await assert.rejects(panel.saveFragment('乙', { description: '门' }));
    await assert.rejects(panel.saveFragment('乙', { index: 0, original: '雨', description: '雾' }));
    await assert.rejects(panel.removeFragment('乙', card.fragments[0]));
    await assert.rejects(panel.settleInfiltration('乙', ['一', '二', '三'], '雨'));
    scope.个人名单.甲 = ['甲'];
    await assert.rejects(panel.character('乙'));
    assert.deepEqual(data.get('角色.乙.怪诞碎片'), [{ 描述: '雨' }]);
    panel.dispose();
});

test('范围只接受原生名单对象，格式错误不放宽权限或覆盖原值', async () => {
    const { ei, data } = fixture();
    ei.me = 'GM';
    const panel = await createPanel(ei);
    const initial = data.get('角色可见范围');
    for (const invalid of [
        '',
        JSON.stringify(initial),
        { room: null, viewers: [] },
        { room: null, viewers: { 甲: '乙' } },
    ]) {
        await assert.rejects(panel.saveSettings({ config: invalid }), /角色可见范围格式有误/);
        assert.deepEqual(data.get('角色可见范围'), initial);
        data.set('角色可见范围', invalid);
        await assert.rejects(panel.visibleActors(), /角色可见范围格式有误/);
        data.set('角色可见范围', initial);
    }
    panel.dispose();
});

test('清空选择不发指令，撤销按角色和删除逆序恢复原记录，失败后可重试', async () => {
    const { ei, messages, data } = fixture();
    ei.me = 'GM';
    const entries = ['甲', '乙', '丙'].map((description) => ({ 描述: description }));
    data.set('角色.甲.怪诞碎片', entries);
    const panel = await createPanel(ei);
    panel.selectTarget('甲');
    panel.toggleMood('一');
    panel.toggleMood('二');
    panel.clearSelection();
    assert.deepEqual(panel.selection, []);
    await panel.removeFragment('甲', { index: 1, description: '乙' });
    await panel.removeFragment('甲', { index: 0, description: '甲' });
    assert.equal(panel.canUndoDelete('乙'), false);
    assert.equal(panel.canUndoDelete('甲'), true);
    const assign = ei.assign;
    ei.assign = async () => {
        throw Error('RATE_LIMITED');
    };
    await assert.rejects(panel.undoDelete('甲'), /RATE_LIMITED/);
    ei.assign = assign;
    await panel.undoDelete('甲');
    assert.deepEqual(data.get('角色.甲.怪诞碎片'), [entries[0], entries[2]]);
    ei.me = '乙';
    await assert.rejects(panel.undoDelete('甲'), /DK/);
    ei.me = 'GM';
    await panel.undoDelete('甲');
    assert.deepEqual(data.get('角色.甲.怪诞碎片'), entries);
    assert.equal(panel.canUndoDelete('甲'), false);
    assert.deepEqual(messages, []);
    panel.dispose();
});

test('两版范围快捷项可往返保存，立绘只合并修改的行', async () => {
    const { ei, data } = fixture();
    ei.me = 'GM';
    ei.now.npcs = ['向导'];
    const panel = await createPanel(ei);
    const { portraitRow } = await import('../src/platform/settings.ts');
    const untouched = { 角色: '乙', 图片: '', 缩放: 0.9, 水平偏移: 0, 垂直偏移: 0 };
    data.set('角色立绘', [untouched]);
    await panel.saveSettings({
        config: { room: ['甲', '向导'], viewers: { 甲: ['甲', '向导'] } },
        image: 'echois-image',
        rows: [portraitRow('甲')],
    });
    const { config } = await panel.scopeSettings();
    assert.deepEqual(data.get('角色立绘'), [untouched, { ...untouched, 角色: '甲', 缩放: 1 }]);
    assert.equal(data.get('默认立绘'), 'echois-image');
    await panel.setScope('甲', config.viewers.甲);
    ei.me = '甲';
    assert.deepEqual(await panel.visibleActors(), ['甲', '向导']);
    await assert.rejects(panel.saveSettings({ image: '' }), /DK/);
    ei.me = 'GM';
    await panel.setScope('甲', ['甲']);
    ei.me = '甲';
    assert.deepEqual(await panel.visibleActors(), ['甲']);
    panel.dispose();
});

test('切角保留各自的渗透草稿，换观看者则清空', async () => {
    const { ei } = fixture();
    ei.me = 'GM';
    const panel = await createPanel(ei);
    const { effectScope, ref, nextTick } = await import('vue');
    const { useInfiltration } = await import('../src/composables/useInfiltration.ts');
    const scope = effectScope();
    const card = ref(null),
        viewer = ref('GM'),
        name = ref('');
    const { dreamDraft } = scope.run(() => useInfiltration({ panel, card, viewer, name }));
    async function activate(actor) {
        card.value = await panel.character(actor);
        name.value = actor;
        await nextTick();
    }
    await activate('甲');
    dreamDraft.value.chosen.push('一');
    dreamDraft.value.text = '回声';
    await activate('乙');
    assert.deepEqual(dreamDraft.value.chosen, []);
    assert.equal(dreamDraft.value.text, '');
    await activate('甲');
    assert.deepEqual(dreamDraft.value.chosen, ['一']);
    assert.equal(dreamDraft.value.text, '回声');
    viewer.value = ei.me = '甲';
    await activate('甲');
    assert.equal(dreamDraft.value.text, '');
    scope.stop();
    panel.dispose();
});

test('检定的本地选择、取消和清空都不触发宿主读取或刷新', async () => {
    const { ei, data, messages } = fixture();
    const rows = data.get('角色.甲.心境表');
    rows[0].状态 = rows[2].状态 = '正常';
    data.set('角色.甲.渗透豁免', '二');
    const panel = await createPanel(ei);
    const { effectScope, ref, nextTick } = await import('vue');
    const { useCheck } = await import('../src/composables/useCheck.ts');
    const card = ref(await panel.character());
    const name = ref('甲');
    let reads = 0,
        changes = 0;
    const read = ei.read;
    ei.read = (...args) => {
        reads++;
        return read(...args);
    };
    panel.onChange(() => changes++);
    const scope = effectScope();
    const check = scope.run(() =>
        useCheck({
            panel,
            card,
            name,
            gm: ref(false),
            busy: ref(false),
            message: ref(''),
            canAct: ref(true),
        }),
    );
    assert.equal(check.checkLabel.value, '硬撑检定');
    check.toggleMood('一');
    check.modifier.value = 2;
    check.toggleMood('二');
    check.toggleMood('四');
    check.toggleMood('三');
    assert.deepEqual(check.selected.value, ['一', '三']);
    assert.equal(check.checkLabel.value, '潮汐池检定');
    name.value = '乙';
    await nextTick();
    assert.deepEqual(check.selected.value, []);
    name.value = '甲';
    card.value = { ...card.value };
    await nextTick();
    assert.equal(check.modifier.value, 2);
    check.toggleMood('一');
    assert.equal(check.modifier.value, 2);
    check.toggleMood('三');
    assert.equal(check.modifier.value, 0);
    for (const wet of ['二', '四']) {
        check.toggleMood(wet);
        for (const alias of ['一', '二', '三', '四'])
            if (alias !== wet) check.toggleMood(alias);
        assert.deepEqual(check.selected.value, [wet]);
        assert.equal(check.checkLabel.value, '风干');
        check.actOnSelection();
    }
    check.toggleMood('三');
    check.modifier.value = -1;
    check.clearSelection();
    assert.equal(check.modifier.value, 0);
    check.toggleMood('一');
    check.modifier.value = 2;
    const msg = ei.msg;
    ei.msg = () => { throw Error('RATE_LIMITED'); };
    check.actOnSelection();
    assert.deepEqual(check.selected.value, ['一']);
    assert.equal(check.modifier.value, 2);
    ei.msg = msg;
    check.actOnSelection();
    assert.deepEqual(messages, ['.wind 二', '.wind 四', '.tide 一 m2']);
    assert.equal(check.modifier.value, 0);
    assert.deepEqual(check.selected.value, []);
    assert.equal(reads, 0);
    assert.equal(changes, 0);
    scope.stop();
    panel.dispose();
});

test('手动改格同步豁免，超过 16 条路径时保留整表扩展列', async () => {
    const { ei, data } = fixture();
    const key = '角色.甲.心境表';
    const rows = Array.from({ length: 18 }, (_, i) => ({
        简称: '格' + i,
        心境: '句' + i,
        区域: i < 12 ? '潮汐池' : '成长圈',
        面向: '暗面',
        状态: '湿格',
        备注: '保留',
    }));
    data.set(key, rows);
    const panel = await createPanel(ei);
    await panel.setMoods('甲', ['格0'], 3);
    assert.equal(data.get('角色.甲.渗透豁免'), '格0');
    await panel.setMoods(
        '甲',
        rows.map((r) => r.简称),
        0,
    );
    assert.equal(data.get('角色.甲.渗透豁免'), '');
    assert.ok(data.get(key).every((r) => r.状态 === '正常' && r.备注 === '保留'));
    panel.dispose();
});

test('旧名单未重建时不初始化成默认公开', async () => {
    const { ei, data } = fixture();
    ei.me = 'GM';
    data.set('actorScope', { room: [], viewers: {} });
    await assert.rejects(createPanel(ei), /重建角色可见范围/);
    assert.equal(data.has('角色可见范围'), false);
});

test('每次打开添加角色都更新候选，保留名单草稿并忽略上一次打开的迟到结果', async () => {
    const { ref } = await import('vue');
    const { useSettings } = await import('../src/ui/card/settings/useSettings.ts');
    const { ei, data } = fixture();
    ei.me = 'GM';
    const panel = await createPanel(ei);
    const view = {
        ...panel,
        host: ei,
        gm: ref(true),
        name: ref('甲'),
        viewer: ref('GM'),
        message: ref(''),
    };
    const settings = useSettings(view);
    await settings.toggle();
    settings.setRoster(['甲']);
    settings.setRule(['甲']);
    const { adding, draft } = settings;
    const delayed = Promise.withResolvers();
    const old = await panel.scopeSettings();
    view.scopeSettings = () => delayed.promise;
    adding.value = true;
    adding.value = false;
    view.scopeSettings = panel.scopeSettings;
    data.set('角色.玩家', ['甲', '乙', '丙']);
    adding.value = true;
    await new Promise(setImmediate);
    delayed.resolve(old);
    await new Promise(setImmediate);
    assert.deepEqual(draft.value.available, ['甲', '乙', '丙']);
    assert.deepEqual(draft.value.config, { room: ['甲'], viewers: { 甲: ['甲'] } });
    adding.value = false;
    data.set('角色.玩家', ['甲', '丙', '丁']);
    adding.value = true;
    await new Promise(setImmediate);
    assert.deepEqual(draft.value.available, ['甲', '丙', '丁']);
    settings.reset();
    assert.deepEqual(settings.roster.value, ['甲', '丙', '丁']);
    assert.equal(settings.dirty.value, false);
    panel.dispose();
});

test('仅订阅整表即可刷新行数不变的检定和风干，多格与豁免合并刷新', async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    const { ei, data, messages } = fixture();
    const base = '角色.甲.心境表';
    const listeners = new Map();
    ei.subscribe = (key, cb) => {
        assert.ok(!listeners.has(key));
        listeners.set(key, cb);
        return () => listeners.delete(key);
    };
    const panel = await createPanel(ei);
    let updates = 0;
    panel.onChange(() => updates++);
    assert.equal(listeners.size, 8);
    const update = (key, value) => {
        data.set(key, value);
        listeners.get(key)(value);
    };
    const setStates = (states) => {
        const rows = structuredClone(data.get(base));
        states.forEach((state, i) => (rows[i].状态 = state));
        update(base, rows);
    };
    setStates(['正常']);
    t.mock.timers.tick(20);
    assert.equal(updates, 1);
    assert.deepEqual((await panel.character()).wet, ['二', '三']);
    setStates(['湿格']);
    t.mock.timers.tick(20);
    assert.equal(updates, 2);
    assert.equal((await panel.character()).infiltrationDue, true);
    setStates(['湿格', '正常', '正常']);
    update('角色.甲.渗透豁免', '一');
    t.mock.timers.tick(20);
    assert.equal(updates, 3);
    const exempt = await panel.character();
    assert.deepEqual(exempt.wet, []);
    assert.equal(exempt.moods[0].state, 3);
    assert.equal(exempt.moods[3].state, 1);
    assert.deepEqual(messages, []);
    const previous = listeners.get(base);
    previous();
    await panel.watchCharacter('乙');
    previous();
    t.mock.timers.tick(20);
    assert.equal(updates, 3);
    assert.equal(listeners.size, 8);
    assert.ok(![...listeners.keys()].some((k) => k.startsWith('角色.甲.')));
    assert.ok(![...listeners.keys()].some((key) => key.startsWith('角色.乙.心境表.')));
    listeners.get('角色.乙.心境表')();
    t.mock.timers.tick(20);
    assert.equal(updates, 4);
    listeners.get('角色.乙.心境表')();
    listeners.get('角色.乙.怪诞碎片')();
    panel.dispose();
    assert.equal(listeners.size, 0);
});

test('DK 读到改名、恢复正常、沉底或成长圈的失效豁免，只清空整份名单一次', async () => {
    await Promise.all(
        ['改名', '正常', '沉底', '成长圈'].map(async (change) => {
            const { ei, data, messages } = fixture();
            ei.me = 'GM';
            const panel = await createPanel(ei);
            const key = '角色.甲.渗透豁免';
            const table = data.get('角色.甲.心境表');
            data.set(key, '一 二');
            if (change === '改名') table[1].简称 = '新名';
            else if (change === '成长圈') table[1].区域 = change;
            else table[1].状态 = change;
            const before = structuredClone(table);
            const writes = [];
            const assign = ei.assign;
            ei.assign = async (key, value) => {
                writes.push([key, value]);
                await assign(key, value);
            };
            const [card, due] = await Promise.all([
                panel.character('甲'),
                panel.needsInfiltration('甲'),
            ]);
            assert.deepEqual(writes, [[key, '']]);
            assert.equal(data.get(key), '');
            assert.equal(card.moods[0].state, 1);
            assert.equal(due, change === '改名');
            assert.equal(card.infiltrationDue, due);
            assert.deepEqual(data.get('角色.甲.心境表'), before);
            assert.deepEqual(messages, []);
            panel.dispose();
        }),
    );
});

test('玩家按空名单显示失效豁免，旁观和本人均不自动写入，坏表保留原错误', async () => {
    const { ei, data } = fixture();
    const panel = await createPanel(ei);
    for (const name of ['甲', '乙']) {
        const key = '角色.' + name + '.渗透豁免';
        data.set(key, '一 旧名');
        assert.deepEqual((await panel.character(name)).wet, ['一', '二', '三']);
        assert.equal(data.get(key), '一 旧名');
    }
    ei.me = 'GM';
    data.get('角色.甲.心境表')[0].状态 = '错误';
    await assert.rejects(panel.character('甲'), /第1行无效/);
    assert.equal(data.get('角色.甲.渗透豁免'), '一 旧名');
    panel.dispose();
});

test('整表读取时复查分步更新的豁免，保留已同步的新名单', async () => {
    const { ei, data } = fixture();
    ei.me = 'GM';
    const panel = await createPanel(ei);
    const base = '角色.甲.心境表';
    const key = '角色.甲.渗透豁免';
    data.set(key, '旧名');
    const read = ei.read;
    let passes = 0;
    ei.read = async (k) => {
        if (k === base && ++passes === 2) data.set(key, '一');
        return read(k);
    };
    assert.deepEqual((await panel.character('甲')).wet, ['二', '三']);
    assert.equal(data.get(key), '一');
    panel.dispose();
});

test('DK 的头像提示按空名单处理失效豁免，不写角色变量', async () => {
    const { ei, data } = fixture();
    ei.me = 'GM';
    const panel = await createPanel(ei);
    data.set('角色.乙.渗透豁免', '旧名');
    assert.equal(await panel.needsInfiltration('乙'), true);
    assert.equal(data.get('角色.乙.渗透豁免'), '旧名');
    panel.dispose();
});

for (const [layout, limit] of [
    ['card', 12],
    ['abyss', 10],
]) {
    test(layout + ' 头像只刷新变动角色，超额轮询，切角和撤权释放订阅', async (t) => {
        const { effectScope, ref, nextTick } = await import('vue');
        const { useInfiltrationFlags } = await import('../src/composables/useInfiltrationFlags.ts');
        t.mock.timers.enable({ apis: ['setTimeout'] });
        const scope = effectScope();
        const listeners = new Map();
        const calls = [];
        let show;
        const host = {
            onVisible(cb) {
                show = cb;
                return () => {
                    show = null;
                };
            },
            subscribe(key, cb) {
                assert.ok(!listeners.has(key));
                listeners.set(key, cb);
                return () => listeners.delete(key);
            },
        };
        const others = Array.from({ length: limit }, (_, i) => '玩家' + i);
        const name = ref('甲');
        const names = ref(['甲', ...others, '乙']);
        const late = Promise.withResolvers();
        let result = true;
        const view = {
            host,
            name,
            names,
            viewer: ref('甲'),
            card: ref({ name: '甲', infiltrationDue: false }),
            needsInfiltration: async (n) => {
                calls.push(n);
                return result;
            },
        };
        const flagged = scope.run(() => useInfiltrationFlags(view, layout));
        const settle = () => new Promise(setImmediate);
        await settle();
        assert.equal(listeners.size, 2 * limit);
        assert.deepEqual(calls.splice(0), [...others, '乙']);
        assert.equal(flagged('甲'), false);
        assert.equal(flagged('玩家0'), true);
        result = false;
        listeners.get('角色.玩家0.心境表')();
        listeners.get('角色.玩家0.渗透豁免')();
        t.mock.timers.tick(20);
        await settle();
        assert.deepEqual(calls.splice(0), ['玩家0']);
        assert.equal(flagged('玩家0'), false);
        assert.equal(flagged('玩家1'), true);
        t.mock.timers.tick(6000);
        await settle();
        assert.deepEqual(calls.splice(0), ['乙']);
        name.value = '玩家0';
        names.value = ['甲', '玩家0', '乙'];
        await nextTick();
        await settle();
        assert.deepEqual(calls.splice(0), ['甲', '乙']);
        assert.equal(listeners.size, 4);
        assert.equal(flagged('玩家1'), false);
        t.mock.timers.tick(12000);
        assert.deepEqual(calls, []);
        result = late.promise;
        const old = listeners.get('角色.乙.心境表');
        old();
        t.mock.timers.tick(20);
        names.value = ['甲', '玩家0'];
        result = false;
        await nextTick();
        late.resolve(true);
        await settle();
        assert.equal(flagged('乙'), false);
        assert.equal(listeners.size, 2);
        show(false);
        await nextTick();
        assert.equal(listeners.size, 0);
        result = true;
        show(true);
        await settle();
        assert.equal(flagged('甲'), true);
        assert.equal(flagged('玩家0'), false);
        scope.stop();
        assert.equal(listeners.size, 0);
        assert.equal(show, null);
    });
}

test('梦境 98 窗口拖动、八向缩放及视口缩小不越界', async () => {
    const { apps, defaults, drag, fit } = await import('../src/ui/dream/windows.ts');
    for (const area of [
        { w: 1194, h: 766 },
        { w: 810, h: 540 },
        { w: 700, h: 380 },
    ]) {
        for (const app of apps) {
            const start = fit(defaults(area)[app], area, app);
            for (const edge of ['', 'n', 'e', 's', 'w', 'ne', 'nw', 'se', 'sw']) {
                for (const delta of [-2000, 2000]) {
                    const next = drag(start, area, app, edge, delta, delta);
                    assert.deepEqual(fit(next, area, app), next);
                    if (edge.includes('w')) assert.equal(next.x + next.w, start.x + start.w);
                    if (edge.includes('n')) assert.equal(next.y + next.h, start.y + start.h);
                }
            }
        }
    }
    const start = { x: 40, y: 50, w: 330, h: 350 };
    const area = { w: 900, h: 600 };
    assert.deepEqual(drag(start, area, 'control', 'se', 50, 30), { ...start, w: 380, h: 380 });
    assert.deepEqual(drag(start, area, 'control', '', -50, 40), { ...start, x: 0, y: 90 });
});

test('梦境 98 的控制面板保存其他角色的名单时不切换代骰角色', async () => {
    const { ref } = await import('vue');
    const { useSettings } = await import('../src/ui/card/settings/useSettings.ts');
    const { ei } = fixture();
    ei.me = 'GM';
    const panel = await createPanel(ei);
    const selected = [];
    const settings = useSettings({
        ...panel,
        host: ei,
        gm: ref(true),
        name: ref('甲'),
        viewer: ref('GM'),
        message: ref(''),
        selectActor: (actor) => selected.push(actor),
    }, false);
    await settings.toggle();
    settings.draft.value.actor = '乙';
    settings.setRule(['乙']);
    await settings.save();
    assert.equal(settings.editing.value, false);
    assert.deepEqual((await panel.scopeSettings()).config.viewers.乙, ['乙']);
    assert.deepEqual(selected, []);
    panel.dispose();
});

test('梦境桌面为每个窗口独立选择、按角色发言，切换身份后不能沿用代骰', async () => {
    const { ei, data, messages } = fixture();
    ei.me = 'GM';
    const panel = await createPanel(ei);
    for (const n of ['甲', '乙']) {
        for (const row of data.get('角色.' + n + '.心境表')) row.状态 = '正常';
    }
    const a = panel.bindChecks('甲');
    const b = panel.bindChecks('乙');
    a.checks.toggleMood('一');
    b.checks.toggleMood('二');
    const first = await panel.character('甲');
    const second = await panel.character('乙');
    assert.throws(() => a.checks.actOnSelection(second));
    b.checks.actOnSelection(second, 2);
    assert.deepEqual(a.checks.selection, ['一']);
    a.checks.actOnSelection(first);
    assert.deepEqual(messages, ['%乙%.tide 二 m2', '%甲%.tide 一']);
    ei.me = '甲';
    assert.throws(() => b.checks.actOnSelection(second));
    assert.throws(() => panel.bindChecks('乙').checks.actOnSelection(second));
    assert.equal(messages.length, 2);
    a.dispose();
    b.dispose();
    panel.dispose();
});

test('演出使用显示名，只有首位角色发言且有字幕时点亮立绘', async () => {
    const { effectScope, ref, nextTick } = await import('vue');
    const { useBroadcast } = await import('../src/ui/dream/broadcast.ts');
    const { ei, data } = fixture();
    const callbacks = new Map();
    ei.subscribe = (key, fn) => {
        const subs = callbacks.get(key) ?? new Set();
        callbacks.set(key, subs);
        subs.add(fn);
        return () => subs.delete(fn);
    };
    data.set('当前.角色.1', '甲');
    data.set('当前.发言者', '甲');
    data.set('角色.甲.显示名称', '旅人');
    data.set('当前.消息', '你好');
    data.set('当前.场景图', 'echois-sky');
    const scope = effectScope();
    const feed = scope.run(() => useBroadcast(ei, ref('GM')));
    await new Promise(setImmediate);
    assert.equal(feed.speaking.value, true);
    assert.equal(feed.portrait.value, '旅人');
    assert.equal(feed.author.value, '旅人');
    assert.equal(feed.image.value, 'echois-sky');
    for (const fn of callbacks.get('当前.消息')) fn('');
    assert.equal(feed.speaking.value, false);
    for (const fn of callbacks.get('当前.发言者')) fn('乙');
    for (const fn of callbacks.get('当前.消息')) fn('再见');
    await nextTick();
    assert.equal(feed.speaking.value, false);
    assert.equal(feed.author.value, '');
    scope.stop();
    assert.ok([...callbacks.values()].every((subs) => !subs.size));
});
