import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPanel } from '../src/panel.ts';

import { fixture } from './fixture.mjs';
import { effectScope, nextTick, ref } from 'vue';
import { programs, useWindows } from '../src/ui/dream/shell/useWindows.ts';
import { useInfiltrationGate } from '../src/ui/dream/actors/useInfiltrationGate.ts';
import { dialSize, drawClock, dreamTime, wallpaperShade } from '../src/ui/dream/apps/clock.ts';

test('壁纸逐格加深，指针超过十二格后保持最深色，回退时恢复', () => {
    assert.equal(wallpaperShade(0), 0);
    for (let i = 1; i <= 12; i++) assert.ok(wallpaperShade(i) > wallpaperShade(i - 1));
    for (const i of [13, 24, 25]) assert.equal(wallpaperShade(i), wallpaperShade(12));
    assert.equal(wallpaperShade(6.5), wallpaperShade(6));
    assert.equal(wallpaperShade(-1), 0);
});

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

test('低分辨率梦钟只标十二个刻度，指针旋转时不遮挡刻度', () => {
    assert.equal(dialSize, 35);
    const marks = [];
    for (const sign of [-1, 1]) {
        marks.push([0, sign * 12], [sign * 12, 0], [0, sign * 11], [sign * 11, 0]);
        for (const other of [-1, 1]) marks.push([6 * sign, 10 * other], [10 * sign, 6 * other]);
    }
    for (let hour = 0; hour <= 12; hour++) {
        const ticks = new Set();
        drawClock({
            clearRect() {}, save() {}, translate() {}, restore() {},
            fillRect(x, y, w, h) {
                for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) {
                    const r = Math.hypot(i, j);
                    if (r < 10.5 || r > 12.5) continue;
                    if (this.fillStyle === '#352958') ticks.add([i, j].join());
                    else ticks.delete([i, j].join());
                }
            },
        }, hour);
        assert.deepEqual(ticks, new Set(marks.map(point => point.join())));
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
    assert.deepEqual(desk.windows.value.map(w => w.app), ['clock', 'stage', 'speech', 'portrait', 'folder', 'pet']);
    assert.deepEqual(desk.order.value.map(w => w.app), ['folder', 'pet', 'stage', 'clock', 'portrait', 'speech']);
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

test('演出快捷方式同时打开场景和发言，两个任务独立置顶、最小化和关闭', () => {
    const scope = effectScope();
    const desk = scope.run(() => useWindows({ viewer: ref('GM'), names: ref([]) }));
    const app = programs.find(p => p.app === 'stage');
    const [, scene, speech] = desk.windows.value;
    assert.notEqual(scene.layout, speech.layout);
    desk.front(scene);
    assert.equal(desk.top.value, scene);
    speech.hidden = true;
    assert.equal(scene.hidden, false);
    desk.remove(scene);
    assert.ok(desk.windows.value.includes(speech));
    assert.ok(speech.hidden);
    desk.open(app);
    assert.equal(desk.top.value, speech);
    const reopened = desk.windows.value.find(w => w.app === 'stage');
    assert.equal(reopened.hidden, false);
    desk.remove(speech);
    assert.equal(desk.top.value, reopened);
    desk.open(app);
    desk.open(app);
    assert.equal(desk.windows.value.length, 6);
    assert.equal(desk.top.value.app, 'speech');
    scope.stop();
});

test('锁定期间保留演出双窗和检定层级，撤权清理已关闭的窗口，解锁恢复置顶', async () => {
    const scope = effectScope();
    const names = ref(['甲']);
    const desk = scope.run(() => useWindows({ viewer: ref('GM'), names }));
    const [clock, stage, speech, portrait, folder, pet] = desk.windows.value;
    stage.layout.custom = { x: 14, y: 15, w: 600, h: 400 };
    speech.layout.full = true;
    desk.toggleLock();
    desk.front(clock);
    assert.equal(desk.top.value, speech);
    desk.remove(stage);
    desk.openActor('甲');
    const actor = desk.top.value;
    desk.open(programs.find(p => p.app === 'stage'));
    assert.deepEqual(desk.order.value, [folder, pet, stage, clock, portrait, speech, actor]);
    assert.equal(desk.windows.value.at(-1), stage);
    assert.equal(stage.layout.custom.x, 14);
    assert.equal(speech.layout.full, true);
    desk.remove(actor);
    names.value = [];
    await nextTick();
    assert.ok(!desk.order.value.includes(actor));
    desk.remove(portrait);
    desk.toggleLock();
    assert.ok(!desk.order.value.includes(portrait));
    desk.front(clock);
    assert.equal(desk.top.value, clock);
    scope.stop();
});

test('默认桌面在参考尺寸下保留左右窗口重叠和底部文件夹', async () => {
    const { defaults } = await import('../src/ui/dream/shell/windows.ts');
    const layout = defaults({ w: 1190, h: 738 });
    assert.deepEqual(layout.stage, { x: 109, y: 6, w: 935, h: 589 });
    assert.deepEqual(layout.speech, { x: 658, y: 440, w: 532, h: 298 });
    assert.deepEqual(layout.clock, { x: 942, y: 10, w: 248, h: 243 });
    assert.deepEqual(layout.portrait, { x: 0, y: 280, w: 248, h: 255 });
    assert.equal(layout.folder.y + layout.folder.h, 738);
    assert.ok(layout.pet.x + layout.pet.w > layout.stage.x + layout.stage.w);
});

test('梦境 98 窗口拖动、八向缩放及视口缩小不越界', async () => {
    const { apps, defaults, drag, fit } = await import('../src/ui/dream/shell/windows.ts');
    for (const area of [
        { w: 1194, h: 766 },
        { w: 810, h: 540 },
        { w: 700, h: 380 },
    ]) {
        for (const app of [...apps, 'speech']) {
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

test('发言终端直接解析显示名称和副标题，只有两个半角问号触发回退或隐藏', async () => {
    const { useBroadcast } = await import('../src/ui/dream/theatre/broadcast.ts');
    const { ei } = fixture();
    const templates = [];
    const values = new Map([
        ['${当前.发言者}', '向导'],
        ['${角色.${当前.发言者}.显示名称}', '??'],
        ['${角色.${当前.发言者}.副标题}', '摆渡人'],
    ]);
    ei.parse = async (template) => {
        templates.push(template);
        return values.get(template);
    };
    const callbacks = new Map();
    ei.subscribe = (key, fn) => {
        callbacks.set(key, fn);
        return () => callbacks.delete(key);
    };
    const scope = effectScope();
    const feed = scope.run(() => useBroadcast(ei, ref('GM')));
    await new Promise(setImmediate);
    assert.deepEqual(templates, [...values.keys()]);
    assert.equal(feed.author.value, '向导');
    assert.equal(feed.subtitle.value, '摆渡人');
    assert.equal(callbacks.has('角色.向导.假名'), false);
    assert.equal(callbacks.has('角色.向导.真名'), false);
    for (const value of ['？？', '？?', '?？', '???', ' ?? ', '未知变量', '', '??']) {
        callbacks.get('角色.向导.显示名称')(value);
        callbacks.get('角色.向导.副标题')(value);
        assert.equal(feed.author.value, value === '??' ? '向导' : value);
        assert.equal(feed.subtitle.value, value === '??' ? '' : value);
    }
    scope.stop();
    assert.equal(callbacks.size, 0);
});

test('立绘按发言者与第一角色的查找名高亮，不受字幕和显示名称影响', async () => {
    const { useBroadcast } = await import('../src/ui/dream/theatre/broadcast.ts');
    const { ei, data } = fixture();
    const callbacks = new Map();
    ei.subscribe = (key, fn) => {
        const subs = callbacks.get(key) ?? new Set();
        callbacks.set(key, subs);
        subs.add(fn);
        return () => subs.delete(fn);
    };
    const pendingName = Promise.withResolvers();
    const pendingTitle = Promise.withResolvers();
    ei.parse = async (template) => {
        const key = template.slice(2, -1).replace('${当前.发言者}', data.get('当前.发言者'));
        if (key === '角色.乙.显示名称') return pendingName.promise;
        if (key === '角色.乙.副标题') return pendingTitle.promise;
        return data.get(key);
    };
    function speak(name) {
        data.set('当前.发言者', name);
        for (const fn of callbacks.get('当前.发言者')) fn(name);
    }
    data.set('当前.角色.1', '甲');
    data.set('当前.发言者', '甲');
    data.set('角色.甲.显示名称', '旅人');
    data.set('角色.甲.副标题', '乘客');
    data.set('当前.消息', '你好');
    const url = 'https://example.org/scene/sky.png?size=1200&token=a%2Bb';
    data.set('当前.场景图', url);
    const scope = effectScope();
    const feed = scope.run(() => useBroadcast(ei, ref('GM')));
    await new Promise(setImmediate);
    assert.equal(feed.speaking.value, true);
    assert.equal(feed.role.value, '甲');
    assert.equal(feed.portrait.value, '旅人');
    assert.equal(feed.author.value, '旅人');
    assert.equal(feed.subtitle.value, '乘客');
    for (const fn of callbacks.get('角色.甲.副标题')) fn('领航员');
    assert.equal(feed.subtitle.value, '领航员');
    assert.equal(feed.sceneUrl.value, url);
    for (const image of ['', 'echois-station.png', '??', 'echois-night.jpg']) {
        for (const fn of callbacks.get('当前.场景图')) fn(image);
        assert.equal(feed.sceneUrl.value, image === '??' ? '' : image);
    }
    const filename = 'a'.repeat(32) + '_1234567890_Material.webp';
    for (const [raw, expected] of [
        ['#' + filename, 'echois-' + filename],
        ['#echois-night.png', 'echois-night.png'],
        ['#2a2a2a', ''],
        ['#unknown', ''],
        [url + '#view', url + '#view'],
    ]) {
        for (const fn of callbacks.get('当前.场景图')) fn(raw);
        assert.equal(feed.sceneUrl.value, expected);
    }
    for (const fn of callbacks.get('当前.消息')) fn('');
    assert.equal(feed.speaking.value, true);
    speak('旅人');
    assert.equal(feed.speaking.value, false);
    speak('乙');
    for (const fn of callbacks.get('当前.消息')) fn('再见');
    await nextTick();
    assert.equal(feed.speaking.value, false);
    assert.equal(feed.author.value, '');
    assert.equal(feed.subtitle.value, '');
    assert.equal(callbacks.get('角色.甲.副标题').size, 0);
    assert.equal(callbacks.get('角色.甲.显示名称').size, 1); // 立绘仍为甲
    for (const fn of callbacks.get('角色.乙.显示名称')) fn('来客');
    pendingName.resolve('较早的名字');
    await new Promise(setImmediate);
    assert.equal(feed.author.value, '来客');
    assert.equal(feed.calling.value, false);
    for (const fn of callbacks.get('当前.角色.1')) fn('');
    await nextTick();
    assert.equal(feed.role.value, '');
    assert.equal(feed.calling.value, true);
    assert.equal(feed.portrait.value, '');
    speak('');
    await nextTick();
    assert.equal(feed.speaking.value, false);
    assert.equal(feed.author.value, '');
    speak('甲');
    for (const fn of callbacks.get('当前.角色.1')) fn('甲');
    await new Promise(setImmediate);
    pendingTitle.resolve('上一位发言者的副标题');
    await new Promise(setImmediate);
    assert.equal(feed.author.value, '旅人');
    assert.equal(feed.subtitle.value, '乘客');
    assert.equal(feed.calling.value, false);
    assert.equal(feed.speaking.value, true);
    assert.equal(feed.portrait.value, '旅人');
    scope.stop();
    assert.ok([...callbacks.values()].every((subs) => !subs.size));
});

test('渗透仅拦截可见角色，优先本人，撤权或切换身份后重新确认', () => {
    const names = ref(['乙', '甲']);
    const viewer = ref('甲');
    const busy = ref(false);
    const due = ref(new Set(['丙', '乙']));
    const opened = [];
    const scope = effectScope();
    let retry = false;
    const gate = scope.run(() => useInfiltrationGate(
        { names, viewer, busy, panel: { needsFragmentRetry: () => retry } },
        n => due.value.has(n),
        n => opened.push(n),
    ));
    assert.equal(gate.target.value, '乙');
    gate.enter();
    due.value.add('甲');
    assert.equal(gate.confirmed.value, '');
    assert.equal(gate.target.value, '甲');
    gate.enter();
    assert.deepEqual(opened, ['乙', '甲']);
    busy.value = true;
    due.value.delete('甲');
    retry = true;
    busy.value = false;
    assert.equal(gate.confirmed.value, '甲');
    busy.value = true;
    retry = false;
    busy.value = false;
    assert.equal(gate.target.value, '乙');
    gate.enter();
    viewer.value = 'GM';
    assert.equal(gate.confirmed.value, '');
    gate.enter();
    names.value = ['甲'];
    assert.equal(gate.target.value, '');
    assert.equal(gate.confirmed.value, '');
    scope.stop();
});

test('DK 结算其他角色时即使没有心境表通知也能自动解除渗透拦截', async () => {
    const { useInfiltrationFlags } = await import('../src/composables/useInfiltrationFlags.ts');
    const scope = effectScope();
    let due = true;
    const view = {
        host: { onVisible: () => () => {}, subscribe: () => () => {} },
        names: ref(['甲', '乙']),
        viewer: ref('GM'),
        name: ref('甲'),
        card: ref({ name: '甲', infiltrationDue: false }),
        busy: ref(false),
        panel: { needsFragmentRetry: () => false },
        needsInfiltration: async actor => actor === '乙' && due,
    };
    const gate = scope.run(() => useInfiltrationGate(
        view, useInfiltrationFlags(view, 'dream'), () => {},
    ));
    await new Promise(setImmediate);
    gate.enter();
    assert.equal(gate.confirmed.value, '乙');
    for (const remaining of [true, false]) {
        view.busy.value = true;
        await nextTick();
        due = remaining;
        view.busy.value = false;
        await new Promise(setImmediate);
        assert.equal(gate.target.value, remaining ? '乙' : '');
        assert.equal(gate.confirmed.value, remaining ? '乙' : '');
    }
    scope.stop();
});

test('点阵字体迟到时重绘场景名，换场后忽略旧字形请求', async () => {
    const { sceneFont } = await import('../src/ui/dream/theatre/sceneLabels.ts');
    const requests = [];
    const font = sceneFont({
        load(css, chars) {
            const pending = Promise.withResolvers();
            requests.push({ css, chars, ...pending });
            return pending.promise;
        },
    });
    const pixel = '"点阵宋体"';
    const fallback = font('潮声站台', '');
    assert.equal(requests.length, 0);
    assert.equal(font('潮声站台', pixel), fallback);
    assert.equal(font('潮声站台', pixel), fallback);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].css, '88px ' + pixel);
    for (const c of '■…潮声站台◇') assert.ok(requests[0].chars.includes(c));
    requests[0].resolve([]);
    await nextTick();
    assert.ok(font('潮声站台', pixel).includes(pixel));
    font('走廊', pixel);
    font('天台', pixel);
    requests[1].resolve([]);
    await nextTick();
    assert.equal(font('天台', pixel), fallback);
    requests[2].reject(new Error('离线'));
    await new Promise(setImmediate);
    assert.equal(font('天台', pixel), fallback);
});

test('场景名错峰解码，始终保留一处原名，切换时清除旧名', async () => {
    const { sceneLabels } = await import('../src/ui/dream/theatre/sceneLabels.ts');
    const name = '潮声站台';
    const frames = Array.from({ length: 400 }, (_, i) => sceneLabels(name, i / 8));
    assert.ok(frames.every((labels) => labels.length === 4 && labels.includes(name)));
    for (let i = 0; i < 4; i++) {
        assert.ok(frames.some((labels) => labels[i] === name));
        assert.ok(frames.some((labels) => labels[i] !== name));
    }
    assert.ok(sceneLabels('小镇', 1).includes('小镇'));
    assert.deepEqual(sceneLabels('', 1), Array(4).fill('等待场景'));
});

test('演出蒙版分别锚定上下边，宽窗扩列、竖窗延长实心段', async () => {
    const { sceneLayout } = await import('../src/ui/dream/theatre/sceneLayout.ts');
    const original = sceneLayout(1600, 900);
    assert.deepEqual(original.map(({ x, y }) => [x, y]), [[76, 0], [443, 231], [806, 0], [1173, 136]]);
    for (const [w, h] of [[2000, 900], [1600, 1440], [441, 575], [215, 121]]) {
        const strips = sceneLayout(w, h);
        strips.forEach(({ x, y, width, height }, i) => {
            assert.ok(x >= 0 && x + width <= w && y >= 0 && y + height <= h);
            assert.equal(i % 2 ? y + height : y, i % 2 ? h : 0);
            if (i) assert.ok(strips[i - 1].x + strips[i - 1].width < x);
            if (w === 2000) assert.equal(width, original[i].width + 100);
            if (h === 1440) assert.equal(height, original[i].height + 540);
        });
    }
});

test('布局按观看者保存，重挂恢复位置、层级和锁定，发言者与代骰目标不影响归属', async () => {
    const { ei, data } = fixture();
    ei.toast = () => {};
    const viewer = ref('甲');
    const names = ref(['甲', '乙']);
    const mount = async () => {
        const scope = effectScope();
        const desk = scope.run(() => useWindows({ viewer, names, host: ei }));
        await new Promise(setImmediate);
        return { scope, desk };
    };
    const first = await mount();
    const [clock, scene, speech] = first.desk.windows.value;
    const box = { x: 35, y: 27, w: 712, h: 423 };
    scene.layout.custom = box;
    clock.hidden = true;
    speech.layout.full = true;
    first.desk.openActor('乙');
    first.desk.front(scene);
    data.set('当前.发言者', '乙');
    await first.desk.toggleLock();
    const saved = data.get('梦境布局_甲');
    assert.ok(saved);
    assert.ok(!data.has('梦境布局_乙'));
    await first.desk.toggleLock();
    scene.layout.custom.x = 85;
    first.scope.stop();
    const { scope, desk } = await mount();
    assert.equal(desk.locked.value, true);
    assert.equal(desk.top.value.app, 'stage');
    assert.deepEqual(desk.top.value.layout.custom, { x: 35, y: 27, w: 712, h: 423 });
    assert.equal(desk.actors.value[0].actor, '乙');
    assert.equal(desk.windows.value.find(w => w.app === 'clock').hidden, true);
    assert.equal(desk.windows.value.find(w => w.app === 'speech').layout.full, true);
    ei.me = viewer.value = '乙';
    await new Promise(setImmediate);
    assert.equal(desk.locked.value, false);
    assert.equal(desk.actors.value.length, 0);
    desk.remove(desk.top.value);
    await desk.toggleLock();
    assert.notDeepEqual(data.get('梦境布局_乙'), saved);
    names.value = ['甲'];
    ei.me = viewer.value = '甲';
    await new Promise(setImmediate);
    assert.equal(desk.actors.value.length, 0);
    assert.equal(desk.top.value.layout.custom.x, 35);
    scope.stop();
});

test('布局读取忽略切角前的迟到结果，写入失败仅本次锁定', async () => {
    const { ei } = fixture();
    const late = Promise.withResolvers();
    const viewer = ref('甲');
    const scope = effectScope();
    const notices = [];
    ei.toast = t => notices.push(t);
    ei.read = async key => key === '梦境布局_甲' ? late.promise : '未知变量';
    ei.assign = async () => { throw new Error('DENIED'); };
    const desk = scope.run(() => useWindows({ viewer, names: ref([]), host: ei }));
    ei.me = viewer.value = '乙';
    await nextTick();
    late.resolve({ v: 1, windows: [['clock', 0, 0]] });
    await new Promise(setImmediate);
    assert.equal(desk.windows.value.length, 6);
    assert.equal(desk.locked.value, false);
    await desk.toggleLock();
    assert.equal(desk.locked.value, true);
    assert.match(notices[0], /仅本次锁定/);
    scope.stop();
});

test('布局字段转义、校验和容量限制', async () => {
    const { layoutKey, unpackLayout } = await import('../src/ui/dream/shell/savedLayout.ts');
    assert.notEqual(layoutKey('a.b'), layoutKey('a_2e_b'));
    assert.ok(!layoutKey('a.b').includes('.'));
    assert.throws(() => unpackLayout({ v: 1, windows: [['stage', 0, 0, 0, 0, -1, 0]] }));
    assert.throws(() => unpackLayout({ v: 1, windows: [['stage', 0, 0], ['stage', 0, 0]] }));
    const { ei, data } = fixture();
    const names = ref(Array.from({ length: 120 }, (_, i) => '角色' + i));
    const notices = [];
    ei.toast = t => notices.push(t);
    const scope = effectScope();
    const desk = scope.run(() => useWindows({ viewer: ref('甲'), names, host: ei }));
    await new Promise(setImmediate);
    names.value.forEach(desk.openActor);
    await desk.toggleLock();
    assert.match(notices[0], /布局过大/);
    assert.ok(!data.has(layoutKey('甲')));
    scope.stop();
});
