import test from 'node:test';
import assert from 'node:assert/strict';
import { bubblePoint, crack, fishShape, position } from '../src/ui/abyss/geometry.js';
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
        assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 70);
        assert.ok(Math.hypot(a.x - end.x, a.y - end.y) < 0.01);
    }
});
test('成长圈按三、二、一排列，单个气泡居中', () => {
    const points = Array.from({ length: 6 }, (_, i) => bubblePoint(i, 6));
    assert.deepEqual(
        points.map((p) => p.top),
        ['90px', '90px', '90px', '162.5px', '162.5px', '235px'],
    );
    assert.equal(bubblePoint(0, 1).left, '560px');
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
            if (prev.front !== point.front) assert.ok(Math.abs(point.x - 560) > 430);
            if (prev.x < 560 !== point.x < 560) passes.push(point.front);
            prev = point;
        }
        assert.deepEqual(passes, [false, true]);
    }
});
