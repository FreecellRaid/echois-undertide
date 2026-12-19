import { loadCommand } from '../../test/commands.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPanel } from '../src/panel.ts';

import { fixture } from './fixture.mjs';

test('单击晾干只发一次指令，原湿格恢复正常、沉底变湿格，成长圈不变', async () => {
    const dry = loadCommand('dry');
    const { ei, data, messages } = fixture();
    const rows = Array.from({ length: 13 }, (_, i) => ({
        简称: '格' + i,
        心境: '心境' + i,
        区域: i === 12 ? '成长圈' : '潮汐池',
        面向: '暗面',
        状态: i < 2 || i === 12 ? '湿格' : '沉底',
    }));
    data.set('角色.甲.心境表', rows);
    data.set('角色.甲.渗透豁免', '格0');
    ei.msg = (msg) => {
        messages.push(msg);
        const { effects } = dry({ phase: msg.split(' ')[1] }, '甲', (name, key) =>
            data.get('角色.' + name + '.' + key),
        );
        for (const effect of effects) {
            if (effect.type === 'setField') data.set('角色.甲.' + effect.path, effect.value);
            else if (effect.type === 'sendMsg') messages.push(effect.value);
        }
    };
    const panel = await createPanel(ei);
    const job = panel.autoDry();
    await assert.rejects(panel.autoDry(), /正在晾干/);
    await job;
    assert.deepEqual(messages, ['.dry']);
    assert.deepEqual(
        (await panel.character()).moods.map((m) => m.state),
        [0, 0, ...Array(10).fill(3), 1],
    );
    panel.dispose();
});

test('沉底后晾干不再渗透，风干后重新检定才计入渗透', async () => {
    const { ei, data, messages } = fixture();
    const aliases = ['一', '二', '三'];

    function run(command, args = {}) {
        const script = loadCommand(command);
        const { effects } = script(
            args,
            '甲',
            (_, key) => data.get('角色.甲.' + key),
            () => ({ result: 6 }),
            () => ({}),
        );
        for (const effect of effects) {
            if (effect.type === 'setField') data.set('角色.甲.' + effect.path, effect.value);
            else if (effect.type === 'sendMsg') messages.push(effect.value);
        }
    }
    ei.me = 'GM';
    const dk = await createPanel(ei);
    await dk.settleInfiltration('甲', aliases, '海雾');
    run('dry');
    assert.deepEqual(
        (await dk.character('甲')).moods.map((m) => m.state),
        [3, 3, 3, 1],
    );
    assert.equal(await dk.needsInfiltration('甲'), false);
    await assert.rejects(dk.settleInfiltration('甲', aliases, '海雾'));
    dk.dispose();

    ei.me = '甲';

    const pl = await createPanel(ei);
    assert.deepEqual((await pl.character()).wet, []);
    await assert.rejects(pl.settleInfiltration('甲', aliases, '海雾'));
    await assert.rejects(pl.setMoods('甲', ['四'], 3));
    assert.throws(() => run('tide', { mood1: '一' }), /只能使用正常心境/);
    assert.throws(() => run('tide', { wetOnFailure: 'w一' }), /只能使用正常心境/);
    pl.toggleMood('一');
    pl.actOnSelection(await pl.character());
    assert.equal(messages.at(-1), '.wind 一');
    run('wind', { mood: '一' });
    run('tide', { mood1: '一' });
    assert.deepEqual((await pl.character()).wet, ['一']);
    run('wind', { mood: '二' });
    run('tide', { mood1: '二' });
    assert.equal((await pl.character()).infiltrationDue, false);
    run('wind', { mood: '三' });
    run('tide', { mood1: '三' });
    assert.equal((await pl.character()).infiltrationDue, true);
    assert.equal(await pl.needsInfiltration('甲'), true);
    pl.dispose();
});
