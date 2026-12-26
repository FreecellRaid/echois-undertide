import { margin, refract, slices } from "../src/ui/abyss/scene/refraction.ts";
import { defaultQuality, frameMonitor, paintMotion } from "../src/ui/abyss/scene/waterMotion.ts";
import test from "node:test";
import { describe, moodLabel } from "../src/ui/abyss/scene/interaction.ts";
import { fitViewport } from "../src/ui/abyss/useViewport.ts";
import {
    orbit,
    bottomTrack,
    growthConfig,
    fishConfig,
    lightConfig,
    crackConfig,
    sceneLeft,
    waterConfig,
} from "../src/ui/abyss/config.ts";
import assert from "node:assert/strict";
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
    observationPoint,
} from "../src/ui/abyss/scene/geometry.ts";
import { lightAngle } from "../src/ui/abyss/scene/useLight.ts";
import { lightWater, minnowCounts, washPixels } from "../src/ui/abyss/scene/ocean.ts";
import { portraitRow } from "../src/platform/settings.ts";

test("同一句心境或碎片保持图形，不同文本能改变轮廓", () => {
    for (const generate of [fishShape, crack]) {
        assert.deepEqual(generate("海风", 0), generate("海风", 0));
        assert.notDeepEqual(generate("潮汐", 0), generate("海风", 0));
    }
});
test("满池游动一圈时闭合，两侧的鱼错开穿过中心", () => {
    for (let t = 0; t < 360; t++) {
        const phase = t / 360;
        const a = position(phase, 12),
            b = position(phase + 0.5, 12),
            end = position(phase + 1, 12);
        assert.ok(
            Math.hypot(a.x - b.x, a.y - b.y) >
                70 * Math.min(orbit.radiusX / 438, orbit.radiusY / 135),
        );
        assert.ok(Math.hypot(a.x - end.x, a.y - end.y) < 0.01);
    }
});
test("上方气泡稳定散布，随文案变化，新增气泡不重排已有气泡", () => {
    const moods = Array.from({ length: 6 }, (_, i) => ({ alias: "潮" + i, text: "潮水" + i }));
    const points = scatterBubbles(moods);
    assert.deepEqual(points.slice(0, 5), scatterBubbles(moods.slice(0, 5)));
    for (const [i, p] of points.entries()) {
        assert.ok(p.x >= growthConfig.rangeX[0] && p.x <= growthConfig.rangeX[1]);
        assert.ok(p.y >= growthConfig.rangeY[0] && p.y <= growthConfig.rangeY[1]);
        for (const q of points.slice(0, i)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 100);
    }
});
test("裂缝从边缘伸入海中，分段轮廓稳定且有变化", () => {
    const list = Array.from({ length: 20 }, (_, i) => ({ description: "裂缝" + i }));
    const points = scatterCracks(list);
    assert.deepEqual(scatterCracks(list), points);
    for (const { x, y, description, edge } of points) {
        const { right } = waterEdges(y);
        const offset = [0, y, right - sceneLeft + crackConfig.sideExtension - x, 900 - y][edge];
        if (edge === 0) assert.equal(x + sceneLeft, 0);
        else assert.ok(offset >= crackConfig.edgeInset[0] && offset <= crackConfig.edgeInset[1]);
        assert.ok(crack(description).split(" Z").length > crackConfig.segments[0]);
    }
});
test("鼠标轻微改变光束方向，光源固定在人物上方", () => {
    const origin = 755,
        starts = [],
        rotations = [],
        lengths = [];
    const noop = () => {};
    const ctx = {
        canvas: { height: 900 },
        save: noop,
        restore: noop,
        clearRect: noop,
        drawImage: (_, x, y, width, height) => lengths.push(height),
        translate: (x, y) => starts.push([x, y]),
        rotate: (a) => rotations.push(a),
    };
    assert.equal(Math.abs(lightAngle(origin, origin, 1600)), 0);
    assert.ok(lightConfig.maxTilt <= 5);
    lightWater(ctx, {}, origin, lightAngle(0, origin, 1600), 0, 1);
    lightWater(ctx, {}, origin, lightAngle(1600, origin, 1600), 0, 1);
    assert.equal(starts.length, lightConfig.beamCount * 2);
    const center = lengths.filter((_, i) => Math.abs(rotations[i]) < 0.15);
    assert.ok(center.length > 0);
    for (const sign of [-1, 1]) {
        const side = lengths.filter((_, i) => sign * rotations[i] > 0.48);
        assert.ok(side.length > 0);
        assert.ok(Math.min(...side) > 1.5 * Math.max(...center));
    }
    for (const start of starts) assert.deepEqual(start, [origin, lightConfig.sourceY]);
    for (let i = 0; i < lightConfig.beamCount; i++)
        assert.ok(
            Math.abs(
                rotations[i] -
                    rotations[i + lightConfig.beamCount] -
                    (lightConfig.maxTilt * Math.PI) / 90,
            ) < 0.001,
        );
});
test("指针沿入射方向遮光，关灯时仅清空", () => {
    const draws = [];
    const ctx = {
        canvas: { height: 900 },
        save() {},
        restore() {},
        clearRect() { draws.length = 0; },
        translate(x, y) { this.start = [x, y]; },
        rotate(angle) { this.angle = angle; },
        drawImage() { draws.push([this.globalCompositeOperation, this.start, this.angle]); },
    };
    const shadow = { x: 900, y: 300, strength: 1 };
    lightWater(ctx, {}, 700, 0, 0, 1, shadow);
    assert.equal(draws.length, lightConfig.beamCount + 1);
    assert.deepEqual(draws.at(-1), [
        "destination-out",
        [900, 300],
        Math.atan2(-200, 300 - lightConfig.sourceY),
    ]);
    lightWater(ctx, {}, 700, 0, 0, 0, shadow);
    assert.equal(draws.length, 0);
});
test("立绘以角色为首列，默认行无需嵌套字段", () => {
    assert.deepEqual(Object.entries(portraitRow("小满")), [
        ["actor", "小满"],
        ["image", ""],
        ["scale", 1],
        ["offsetX", 0],
        ["offsetY", 0],
    ]);
});

test("大鱼和小鱼沿同一条轨迹，每圈从人物身前和身后各通过一次", () => {
    for (const count of [1, 5, 12]) {
        const passes = [];
        let prev = position(0.1, count);
        for (let i = 1; i <= 480; i++) {
            const point = position(0.1 + i / 480, count);
            if (prev.front !== point.front)
                assert.ok(Math.abs(point.x - orbit.centerX) > orbit.radiusX * 0.98);
            if (prev.x < orbit.centerX !== point.x < orbit.centerX) passes.push(point.front);
            prev = point;
        }
        assert.deepEqual(passes, [false, true]);
    }
});
test("沉底心境在底部连续往返，每圈两次转向，满池时相向鱼错开", () => {
    const count = 12;
    const dx = bottomTrack.straightLength / 2 + bottomTrack.turnRadius;
    const dy = bottomTrack.turnRadius + bottomTrack.bob;
    const step = (bottomTrack.straightLength + Math.PI * bottomTrack.turnRadius) / 380;

    let turns = 0;
    let last = bottomPoint(0, 0, 2);
    for (let frame = 1; frame <= 760; frame++) {
        const phase = frame / 760;
        const school = Array.from({ length: count }, (_, i) =>
            bottomPoint(phase + i / count, phase * bottomTrack.period, 2 + i * 0.16),
        );
        const first = school[0];
        if (first.direction !== last.direction) turns++;
        assert.ok(Math.abs(first.x - last.x) <= step + 0.001);
        assert.ok(
            Math.abs(first.y - last.y) <=
                step + (1.2 * bottomTrack.bob * bottomTrack.period) / 760 + 0.001,
        );
        last = first;
        school.forEach((p, i) => {
            assert.ok(
                Math.abs(p.x - bottomTrack.centerX) <= dx &&
                    Math.abs(p.y - bottomTrack.centerY) <= dy,
            );
            for (const other of school.slice(i + 1)) {
                assert.ok(Math.abs(other.x - p.x) > 100 || Math.abs(other.y - p.y) > 43);
            }
        });
    }
    assert.equal(turns, 2);
    assert.ok(Math.abs(last.x - bottomPoint(0, 0, 2).x) < 0.001);
});
test("成长气泡的尺寸和漂移按心境固定", () => {
    assert.deepEqual(bubbleStyle("勇气"), bubbleStyle("勇气"));
    assert.notDeepEqual(bubbleStyle("勇气"), bubbleStyle("回声"));
});
test("心境鱼和气泡的随机尺寸遵守配置", () => {
    for (let i = 0; i < 40; i++) {
        const text = String(i);
        const size = fishShape(text).size;
        const diameter = parseFloat(bubbleStyle(text)["--diameter"]);
        assert.ok(size >= fishConfig.scale[0] && size <= fishConfig.scale[1]);
        assert.ok(
            diameter >= growthConfig.size[0] - 0.05 && diameter <= growthConfig.size[1] + 0.05,
        );
    }
});

test("低分辨率底图在两端比例下均铺满左侧，右侧渐隐至纸面", () => {
    for (const height of [225, 300]) {
        const width = 400;
        const data = new Uint8ClampedArray(width * height * 4);
        const image = { width, height, data };
        washPixels(image, 4);
        const alpha = (x, y) => data[(y * width + x) * 4 + 3];
        for (const y of [0, Math.floor(height / 2), height - 1]) {
            assert.equal(alpha(0, y), 255);
            assert.equal(alpha(37, y), 255);
            const edge = Math.floor(waterEdges(y, height).right / 4);
            assert.ok(alpha(edge - 25, y) > 0 && alpha(edge - 25, y) < 255);
            assert.equal(alpha(edge + 5, y), 0);
        }
        let previous = 256;
        for (let pointer = 0; pointer <= 9; pointer++) {
            washPixels(image, pointer);
            assert.ok(data[0] < previous);
            previous = data[0];
        }
        washPixels(image, 13);
        assert.equal(data[0], previous);
    }
});

test("左侧裂缝从画布最左端延伸，海域右缘与顶部垂直对齐", () => {
    const top = waterEdges(0),
        middle = waterEdges(450),
        bottom = waterEdges(900);
    assert.deepEqual([top.left, middle.left, bottom.left], [0, 0, 0]);
    assert.equal(top.right, 1600 - waterConfig.marginRight);
    assert.equal(middle.right, top.right);
    assert.equal(bottom.right, top.right);
    assert.ok(
        scatterCracks(Array.from({ length: 20 }, (_, i) => ({ description: String(i) }))).some(
            (p) => p.edge === 0 && p.x === -sceneLeft,
        ),
    );
});

test("心境鱼提示随豁免标记更新，恢复普通湿格时移除豁免提示", () => {
    const mood = { alias: "拾贝", aspect: "暗", text: "海浪遗落的贝壳", state: 3 };
    assert.match(describe(mood), /\*湿格/);
    const ordinary = describe({ ...mood, state: 1 });
    assert.match(ordinary, /湿格/);
    assert.doesNotMatch(ordinary, /\*湿格/);
});

test("心境鱼用面向确定颜色，用状态确定填充", () => {
    for (const [aspect, color] of [
        ["亮", fishConfig.lightColor],
        ["暗", fishConfig.darkColor],
    ]) {
        const [dry, wet, sunk, raised] = [0, 1, 2, 3].map((state) => fishPaint({ aspect, state }));
        for (const paint of [dry, wet, sunk, raised]) assert.equal(paint.stroke, color);
        assert.equal(dry.fill, color);
        assert.equal(dry.fillOpacity, 1);
        assert.equal(wet.fill, color);
        assert.ok(wet.fillOpacity > 0 && wet.fillOpacity < 1);
        assert.equal(sunk.fill, "none");
        assert.deepEqual(raised, sunk);
    }
});

test("深海手记在 16:9 到 4:3 之间铺满，更窄时等比居中", () => {
    for (const [w, h] of [
        [1600, 900],
        [1280, 800],
        [1152, 768],
        [1024, 768],
    ]) {
        const { height, scale } = fitViewport(w, h);
        assert.equal(1600 * scale, w);
        assert.ok(Math.abs(height * scale - h) < 1e-6);
        assert.equal(waterEdges(height / 2, height).right, waterEdges(450).right);
    }

    assert.deepEqual(fitViewport(800, 900), {
        height: 1200,
        scale: 0.5,
        extraLeft: 0,
        railShift: 0,
    });
});

test("持续掉帧才降档，恢复可见后丢弃之前的样本", () => {
    const slow = frameMonitor();
    for (let i = 0; i < 180; i++) assert.equal(slow(1000 / 60), false);
    slow(0);
    for (let i = 0; i < 59; i++) assert.equal(slow(50), false);
    assert.equal(slow(0), false);
    for (let i = 0; i < 59; i++) assert.equal(slow(50), false);
    assert.equal(slow(50), true);
    assert.equal(slow(50), false);
});
test("静态档清除动态水纹后不继续绘制", () => {
    const calls = [];
    paintMotion(
        { canvas: { width: 400, height: 225 }, clearRect: (...a) => calls.push(a) },
        2,
        "still",
        4,
        1,
    );
    assert.deepEqual(calls, [[0, 0, 400, 225]]);
});

test("超宽画布继续向左拓宽，角色栏最多左移一个栏宽", () => {
    for (const [w, extra, shift] of [
        [1600, 0, 0],
        [1750, 75, 75],
        [1900, 150, 150],
        [2100, 250, 150],
        [3200, 800, 150],
    ]) {
        for (const scale of [1, 0.75]) {
            assert.deepEqual(fitViewport(w * scale, 900 * scale), {
                height: 900,
                scale,
                extraLeft: extra,
                railShift: shift,
            });
        }
    }
});
test("左侧扩展连续采样海水，原有底图和右侧渐隐位置不变", () => {
    function render(width) {
        const image = { width, height: 225, data: new Uint8ClampedArray(width * 225 * 4) };
        washPixels(image, 4);
        return image.data;
    }
    const base = render(400),
        wide = render(600);
    for (let y = 0; y < 225; y++) {
        const row = y * 600 * 4;
        assert.equal(wide[row + 3], 255);
        assert.deepEqual(
            wide.subarray(row + 800, row + 2400),
            base.subarray(y * 1600, (y + 1) * 1600),
        );
    }
});

test("默认使用精细画质，系统减少动态时使用静态", () => {
    const prior = globalThis.matchMedia;
    try {
        globalThis.matchMedia = () => ({ matches: false });
        assert.equal(defaultQuality(), "fine");
        globalThis.matchMedia = () => ({ matches: true });
        assert.equal(defaultQuality(), "still");
    } finally {
        if (prior === undefined) delete globalThis.matchMedia;
        else globalThis.matchMedia = prior;
    }
});

test("折射横条在两档画质下完整覆盖海域，移动不越过底图留边", () => {
    const height = 1079;
    const bands = slices(height);
    assert.ok(bands.some((b) => b.offset(0) !== b.offset(1)));
    for (const fine of [true, false]) {
        let row = 0;
        const ctx = {
            canvas: { width: 1800, height },
            clearRect() {},
            drawImage(_, x, y, w, h, dx, dy, dw, dh) {
                assert.ok(x >= 0 && x <= 2 * margin);
                assert.deepEqual([y, w, dx, dy, dw, dh], [row, 1800, 0, row, 1800, h]);
                row += h;
            },
        };
        refract(ctx, {}, bands, 2, fine);
        assert.equal(row, height);
    }
});

test("静观时鱼群避开人物，各种沉底数量下鱼身不重叠", () => {
    for (let sunk = 0; sunk <= 12; sunk++) {
        const points = [];
        for (const resting of [false, true]) {
            const count = resting ? sunk : 12 - sunk;
            for (let i = 0; i < count; i++) {
                const p = observationPoint(i, count, resting);
                assert.ok(resting ? p.y >= 685 : Math.abs(p.x - 560) > 200);
                for (const old of points)
                    assert.ok(Math.abs(p.x - old.x) >= 130 || Math.abs(p.y - old.y) >= 71);
                points.push(p);
            }
        }
    }
});

test("鱼和气泡共用选择序号，取消后补位并恢复简称", () => {
    const selected = ["门外", "远行", "认路"];
    assert.deepEqual(selected.map((name) => moodLabel(name, selected)), ["Ⅰ", "Ⅱ", "Ⅲ"]);
    selected.splice(1, 1);
    assert.equal(moodLabel("远行", selected), "远行");
    assert.equal(moodLabel("认路", selected), "Ⅱ");
});

test("装饰小鱼按间隔随机分组，首尾相邻也错开，支持固定数量和隐藏", () => {
    for (let count = 0; count <= 12; count++) {
        const groups = minnowCounts(count, [3, 8]);
        assert.equal(groups.length, count);
        groups.forEach((n, i) => {
            assert.ok(Number.isInteger(n) && n >= 3 && n <= 8);
            if (count > 1) assert.notEqual(n, groups[(i + 1) % count]);
        });
    }
    assert.deepEqual(minnowCounts(3, [1, 1]), [1, 1, 1]);
    assert.deepEqual(minnowCounts(3, [0, 0]), [0, 0, 0]);
});
