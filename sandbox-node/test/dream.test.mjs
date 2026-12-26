import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPanel } from '../src/panel.ts';

import { fixture } from './fixture.mjs';
import { effectScope, nextTick, ref } from 'vue';
import { useWindows } from '../src/ui/dream/shell/useWindows.ts';
import { drawClock, dreamTime } from '../src/ui/dream/apps/clock.ts';

test('梦钟满十二格后重新着色，阶段始终按原始指针计算', () => {
    assert.deepEqual(dreamTime(0), { hour: 0, phase: '涟漪' });
    assert.deepEqual(dreamTime(3), { hour: 3, phase: '退潮' });
    assert.deepEqual(dreamTime(6), { hour: 6, phase: '倒灌' });
    assert.deepEqual(dreamTime(9), { hour: 9, phase: '沉没' });
    for (const tick of [12, 24, 36]) {
        assert.equal(dreamTime(tick).hour, 12);
        assert.deepEqual(dreamTime(tick + 1), { hour: 1, phase: '沉没' });
    }
});

test('像素表盘从正上方顺时针着色，满盘后只保留新一圈的扇区', () => {
    function sample(pointer) {
        const pixels = new Map();
        drawClock({
            clearRect() {}, save() {}, translate() {}, restore() {},
            fillRect(x, y) { pixels.set(x + ',' + y, this.fillStyle); },
        }, dreamTime(pointer).hour);
        return ['3,-11', '8,-8', '8,8', '-8,8', '-8,-8'].map(key => pixels.get(key));
    }
    const empty = sample(0);
    const full = sample(12);
    assert.notEqual(full[0], empty[0]);
    assert.deepEqual(sample(3), [...full.slice(0, 2), ...empty.slice(2)]);
    assert.deepEqual(sample(13), [full[0], ...empty.slice(1)]);
});

test('角色窗口去重，显示桌面保留最小化状态，撤权和切换身份关闭失效窗口', async () => {
    const viewer = ref('GM');
    const names = ref(['甲', '乙']);
    const scope = effectScope();
    const desk = scope.run(() => useWindows({ viewer, names }));
    assert.deepEqual(desk.windows.value.map(w => w.app), ['clock', 'pet', 'folder', 'stage', 'portrait']);
    assert.deepEqual(desk.order.value.map(w => w.app), ['pet', 'folder', 'stage', 'portrait', 'clock']);
    desk.openActor('甲');
    desk.openActor('乙');
    desk.openActor('甲');
    assert.equal(desk.actors.value.length, 2);
    assert.equal(desk.top.value.actor, '甲');
    desk.top.value.hidden = true;
    desk.desktop();
    assert.equal(desk.top.value, undefined);
    desk.desktop();
    assert.equal(desk.top.value.actor, '乙');
    names.value = ['甲'];
    await nextTick();
    desk.openActor('乙');
    assert.deepEqual(
        desk.actors.value.map((w) => w.actor),
        ['甲'],
    );
    viewer.value = '甲';
    await nextTick();
    assert.equal(desk.actors.value.length, 0);
    scope.stop();
});

test('梦境 98 窗口拖动、八向缩放及视口缩小不越界', async () => {
    const { apps, defaults, drag, fit } = await import('../src/ui/dream/shell/windows.ts');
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
    const { useSettings } = await import('../src/ui/card/settings/useSettings.ts');
    const { ei } = fixture();
    ei.me = 'GM';
    const panel = await createPanel(ei);
    const selected = [];
    const settings = useSettings(
        {
            ...panel,
            host: ei,
            gm: ref(true),
            name: ref('甲'),
            viewer: ref('GM'),
            message: ref(''),
            selectActor: (actor) => selected.push(actor),
        },
        false,
    );
    await settings.toggle();
    settings.draft.value.actor = '乙';
    settings.setRule(['乙']);
    await settings.save();
    assert.equal(settings.editing.value, false);
    assert.deepEqual((await panel.scopeSettings()).config.viewers.乙, ['乙']);
    assert.deepEqual(selected, []);
    panel.dispose();
});

test('演出使用显示名，只有首位角色发言且有字幕时点亮立绘', async () => {
    const { useBroadcast } = await import('../src/ui/dream/theatre/broadcast.ts');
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
