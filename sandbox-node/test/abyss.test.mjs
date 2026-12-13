import test from 'node:test';
import { 环绕, 沉底, 成长圈, 心境鱼 } from '../src/ui/abyss/scene.config.js';
import assert from 'node:assert/strict';
import {
    bottomPoint,
    bubbleStyle,
    bubblePoint,
    crack,
    fishShape,
    position,
} from '../src/ui/abyss/geometry.js';
import { portraitRow } from '../src/ui/abyss/portraits.js';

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
test('成长圈按三、二、一排列，单个气泡居中', () => {
    const points = Array.from({ length: 6 }, (_, i) => bubblePoint(i, 6));
    assert.deepEqual(
        points.map((p) => p.top),
        [0, 0, 0, 0.5, 0.5, 1].map((r) => 成长圈.首行Y + r * 成长圈.总高度 + 'px'),
    );
    assert.equal(bubblePoint(0, 1).left, 成长圈.中心X + 'px');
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
test('成长气泡的尺寸和漂移按心境固定，倒三角宽度跟随间距设置', () => {
    assert.deepEqual(bubbleStyle('勇气'), bubbleStyle('勇气'));
    assert.notDeepEqual(bubbleStyle('勇气'), bubbleStyle('回声'));
    assert.ok(
        Math.abs(
            parseFloat(bubblePoint(2, 6).left) -
                parseFloat(bubblePoint(0, 6).left) -
                2 * 成长圈.横向间距,
        ) < 0.001,
    );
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
