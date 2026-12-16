import test from 'node:test';
import { 环绕, 沉底, 成长圈, 心境鱼, 光照, 碎片, 海水 } from '../src/ui/abyss/scene.config.js';
import assert from 'node:assert/strict';
import {
    bottomPoint,
    bubbleStyle,
    scatterBubbles,
    scatterCracks,
    waterEdges,
    crack,
    fishPaint,
    fishShape,
    position,
} from '../src/ui/abyss/scene/geometry.js';
import { lightAngle } from '../src/ui/abyss/scene/useLight.js';
import { lightWater } from '../src/ui/abyss/scene/ocean.js';
import { portraitRow } from '../src/ui/abyss/portraits/portraits.js';

test('同一句心境或碎片保持图形，不同文本能改变轮廓', () => {
    for (const generate of [fishShape, crack]) {
        assert.deepEqual(generate('海风', 0), generate('海风', 0));
        assert.notDeepEqual(generate('潮汐', 0), generate('海风', 0));
    }
});
test('满池游动一圈时闭合，两侧的鱼错开穿过中心', () => {
    for (let t = 0; t < 360; t++) {
        const phase = t / 360;
        const a = position(phase, 12),
            b = position(phase + 0.5, 12),
            end = position(phase + 1, 12);
        assert.ok(
            Math.hypot(a.x - b.x, a.y - b.y) > 70 * Math.min(环绕.半宽 / 438, 环绕.半高 / 135),
        );
        assert.ok(Math.hypot(a.x - end.x, a.y - end.y) < 0.01);
    }
});
test('上方气泡稳定散布，随文案变化，新增气泡不重排已有气泡', () => {
    const moods = Array.from({ length: 6 }, (_, i) => ({ 别名: '潮' + i, 原句: '潮水' + i }));
    const points = scatterBubbles(moods);
    assert.deepEqual(points.slice(0, 5), scatterBubbles(moods.slice(0, 5)));
    for (const [i, p] of points.entries()) {
        assert.ok(p.x >= 成长圈.横向范围[0] && p.x <= 成长圈.横向范围[1]);
        assert.ok(p.y >= 成长圈.纵向范围[0] && p.y <= 成长圈.纵向范围[1]);
        for (const q of points.slice(0, i)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 100);
    }
});
test('裂缝从边缘伸入海中，分段轮廓稳定且有变化', () => {
    const list = Array.from({ length: 20 }, (_, i) => ({ description: '裂缝' + i }));
    const points = scatterCracks(list);
    assert.deepEqual(scatterCracks(list), points);
    for (const { x, y, description, edge } of points) {
        const { left, right } = waterEdges(y);
        const offset = [
            x + 150 - left + 碎片.两侧外移,
            y,
            right - 150 + 碎片.两侧外移 - x,
            900 - y,
        ][edge];
        assert.ok(offset >= 碎片.边缘偏移[0] && offset <= 碎片.边缘偏移[1]);
        assert.ok(crack(description).split(' Z').length > 碎片.段数[0]);
    }
});
test('鼠标只改变各束光的方向，光源固定在人物横向中心', () => {
    const origin = 755,
        starts = [],
        rotations = [];
    const noop = () => {};
    const ctx = {
        save: noop,
        restore: noop,
        clearRect: noop,
        fillRect: noop,
        beginPath: noop,
        arc: noop,
        fill: noop,
        createRadialGradient: () => ({ addColorStop: noop }),
        scale: noop,
        translate: (x, y) => starts.push([x, y]),
        rotate: (a) => rotations.push(a),
    };
    assert.equal(Math.abs(lightAngle(origin, origin, 1600)), 0);
    for (const x of [0, 1600]) lightWater(ctx, origin, lightAngle(x, origin, 1600), 0, 1, 0);
    assert.equal(starts.length, 光照.光束数 * 2);
    for (const p of starts) assert.deepEqual(p, [origin, 光照.光源Y]);
    for (let i = 0; i < 光照.光束数; i++)
        assert.ok(
            Math.abs(rotations[i] - rotations[i + 光照.光束数] - (光照.最大偏角 * Math.PI) / 90) <
                0.001,
        );
});
test('立绘以角色为首列，默认行无需嵌套字段', () => {
    assert.deepEqual(Object.entries(portraitRow('小满')), [
        ['角色', '小满'],
        ['图片', ''],
        ['缩放', 1],
        ['横向偏移', 0],
        ['纵向偏移', 0],
    ]);
});

test('大鱼和小鱼沿同一条轨迹，每圈从人物身前和身后各通过一次', () => {
    for (const count of [1, 5, 12]) {
        const passes = [];
        let prev = position(0.1, count);
        for (let i = 1; i <= 480; i++) {
            const point = position(0.1 + i / 480, count);
            if (prev.front !== point.front)
                assert.ok(Math.abs(point.x - 环绕.中心X) > 环绕.半宽 * 0.98);
            if (prev.x < 环绕.中心X !== point.x < 环绕.中心X) passes.push(point.front);
            prev = point;
        }
        assert.deepEqual(passes, [false, true]);
    }
});
test('沉底心境在底部连续往返，每圈两次转向，满池时相向鱼错开', () => {
    const count = 12;
    const dx = 沉底.直线长度 / 2 + 沉底.转弯半径;
    const dy = 沉底.转弯半径 + 沉底.起伏幅度;
    const step = (沉底.直线长度 + Math.PI * 沉底.转弯半径) / 380;

    let turns = 0;
    let last = bottomPoint(0, 0, 2);
    for (let frame = 1; frame <= 760; frame++) {
        const phase = frame / 760;
        const school = Array.from({ length: count }, (_, i) =>
            bottomPoint(phase + i / count, phase * 沉底.周期, 2 + i * 0.16),
        );
        const first = school[0];
        if (first.direction !== last.direction) turns++;
        assert.ok(Math.abs(first.x - last.x) <= step + 0.001);
        assert.ok(
            Math.abs(first.y - last.y) <= step + (1.2 * 沉底.起伏幅度 * 沉底.周期) / 760 + 0.001,
        );
        last = first;
        school.forEach((p, i) => {
            assert.ok(Math.abs(p.x - 沉底.中心X) <= dx && Math.abs(p.y - 沉底.中心Y) <= dy);
            for (const other of school.slice(i + 1)) {
                assert.ok(Math.abs(other.x - p.x) > 100 || Math.abs(other.y - p.y) > 43);
            }
        });
    }
    assert.equal(turns, 2);
    assert.ok(Math.abs(last.x - bottomPoint(0, 0, 2).x) < 0.001);
});
test('成长气泡的尺寸和漂移按心境固定', () => {
    assert.deepEqual(bubbleStyle('勇气'), bubbleStyle('勇气'));
    assert.notDeepEqual(bubbleStyle('勇气'), bubbleStyle('回声'));
});
test('心境鱼和气泡的随机尺寸遵守配置', () => {
    for (let i = 0; i < 40; i++) {
        const text = String(i);
        const size = fishShape(text).size;
        const diameter = parseFloat(bubbleStyle(text)['--diameter']);
        assert.ok(size >= 心境鱼.缩放[0] && size <= 心境鱼.缩放[1]);
        assert.ok(diameter >= 成长圈.尺寸[0] - 0.05 && diameter <= 成长圈.尺寸[1] + 0.05);
    }
});

test('海域左右斜边对称收窄，裂缝和画布共用边界', () => {
    const top = waterEdges(0),
        middle = waterEdges(450),
        bottom = waterEdges(900);
    assert.equal(bottom.left - top.left, 海水.底部单侧收窄);
    assert.equal(top.right - bottom.right, 海水.底部单侧收窄);
    assert.equal(middle.left, (top.left + bottom.left) / 2);
    assert.equal(middle.right, (top.right + bottom.right) / 2);
});

test('心境鱼用面向确定颜色，用状态确定填充', () => {
    for (const [面向, color] of [
        ['亮', 心境鱼.亮面色],
        ['暗', 心境鱼.暗面色],
    ]) {
        const [dry, wet, sunk, raised] = [0, 1, 2, 3].map((state) => fishPaint({ 面向, state }));
        for (const paint of [dry, wet, sunk, raised]) assert.equal(paint.stroke, color);
        assert.equal(dry.fill, color);
        assert.equal(dry.fillOpacity, 1);
        assert.equal(wet.fill, color);
        assert.ok(wet.fillOpacity > 0 && wet.fillOpacity < 1);
        assert.equal(sunk.fill, 'none');
        assert.deepEqual(raised, sunk);
    }
});
