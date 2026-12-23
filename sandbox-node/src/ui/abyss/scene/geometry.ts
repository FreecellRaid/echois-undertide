import { randomFor } from '../../shared/random.ts';
import fields from '../../../resources/fields.json' with { type: 'json' };
import type { Mood, Fragment } from '../../../types/models.ts';
import {
    sceneLeft,
    waterConfig,
    fishConfig,
    orbit,
    bottomTrack,
    growthConfig,
    crackConfig,
} from '../config.ts';

export const sampleRange = (r: () => number, [min, max]: number[]) => min + r() * (max - min);

export function fishPaint({ aspect, state }: Pick<Mood, 'aspect' | 'state'>) {
    const stroke = aspect === fields.dark ? fishConfig.darkColor : fishConfig.lightColor;
    return {
        stroke,
        fill: state === 2 || state === 3 ? 'none' : stroke,
        fillOpacity: state === 1 ? fishConfig.wetOpacity : 1,
    };
}

export function fishShape(text: string) {
    const r = randomFor(text);
    const h = 20 + r() * 16,
        nose = 134 + r() * 9,
        tail = 12 + r() * 24;
    const fin = 45 + r() * 35;
    const length = 15 + r() * 25;
    const tip = fin - 22 + r() * 36;
    return {
        body: `M34 40 Q71 ${40 - h * 1.65} 114 ${40 - h * 0.48} Q${nose} 34 ${nose} 40 Q113 ${40 + h} 81 ${40 + h * 0.77} Q60 ${40 + h * 0.65} 34 46 Z
        M${fin} 27 Q${tip} ${-8 + r() * 21} ${fin + length} 20 L${fin + 23} 27 Z
        M70 54 L92 54 Q85 69 ${43 + r() * 28} ${62 + r() * 16} Z`,
        tail: `M38 39 Q18 34 3 ${42 - tail} L${10 + r() * 13} 42 L3 ${42 + tail} Q19 51 38 46Z`,
        speed: 2 + r() * 2,
        size: sampleRange(r, fishConfig.scale),
    };
}

// Try several seeded locations. A packed scene keeps the best one instead of retrying forever.
function scatter<T, U extends { x: number; y: number }>(
    items: T[],
    distance: number,
    candidate: (item: T, index: number) => U,
) {
    const placed: U[] = [];
    return items.map((item, i) => {
        let best!: U,
            clearance = -1;
        for (let n = 0; n < 64; n++) {
            const point = candidate(item, i);
            let gap = Infinity;
            for (const p of placed) gap = Math.min(gap, Math.hypot(p.x - point.x, p.y - point.y));
            if (gap > clearance) {
                best = point;
                clearance = gap;
            }
            if (gap >= distance) break;
        }
        placed.push(best);
        return { ...item, ...best };
    });
}

export function scatterBubbles(moods: Mood[]) {
    const seeds = moods.map((m) => randomFor('growth:' + m.alias + m.text));
    return scatter(moods, growthConfig.spacing, (_, i) => ({
        x: sampleRange(seeds[i], growthConfig.rangeX),
        y: sampleRange(seeds[i], growthConfig.rangeY),
    }));
}

// Main fault runs along local +X. Each segment has a different width and chipped edges.
export function crack(text: string, extraLength = 0, extendRoot = false) {
    const r = randomFor('fault:' + text);
    const length = sampleRange(r, crackConfig.length) + extraLength;
    const width = sampleRange(r, crackConfig.width);
    const count = Math.max(2, Math.round(sampleRange(r, crackConfig.segments)));
    const strands: string[] = [];
    function strand(
        x: number,
        y: number,
        span: number,
        thickness: number,
        steps: number,
        slope: number,
        branch: boolean,
    ) {
        const start = x;
        let w = thickness;
        for (let i = 1; i <= steps; i++) {
            const t = i === steps ? 1 : (i + r() * 0.6 - 0.3) / steps;
            const nx = start + span * t;
            const ny = y + (nx - x) * (slope + (r() - 0.5) * 1.4);
            const nw = thickness * (1 - t) * (0.35 + r() * 1.05);
            const mid = x + (nx - x) * (0.25 + r() * 0.5);
            const my = y + ((ny - y) * (mid - x)) / (nx - x);
            strands.push(
                `M${x} ${y - w * 0.5} L${mid} ${my - w * (0.25 + r() * 0.75)} L${nx} ${ny - nw * 0.5} L${nx} ${ny + nw * 0.5} L${x + (nx - x) * 0.33} ${y + (ny - y) * 0.33 + w * (0.15 + r() * 0.5)} L${x} ${y + w * 0.5} Z`,
            );
            if (!branch && i < steps && r() < crackConfig.branchChance)
                strand(
                    nx,
                    ny,
                    span * (0.13 + r() * 0.19),
                    nw * 0.53,
                    2 + Math.floor(r() * 3),
                    (r() < 0.5 ? -1 : 1) * (0.65 + r()),
                    true,
                );
            x = nx;
            y = ny;
            w = nw;
        }
    }
    // 左侧裂痕绕屏幕边缘旋转。向外补足根部，保留原有路径和分叉位置。
    if (extendRoot) strands.push(`M0 ${-width / 2} v${width} h${-width} v${-width} Z`);
    strand(0, 0, length, width, count, 0, false);
    return strands.join(' ');
}

// Shared by the wash, the floating particles and the edge cracks. Coordinates are page-relative.
export function waterEdges(y: number, height = 900) {
    const taper = (waterConfig.taper * y) / height;
    return { left: 0, right: 1600 - waterConfig.marginRight - taper };
}

export function scatterCracks(records: Fragment[]) {
    const seeds = records.map((f) => randomFor('edge:' + f.description));
    return scatter(records, crackConfig.spacing, (_, i) => {
        const r = seeds[i],
            edge = Math.floor(r() * 4),
            inset = sampleRange(r, crackConfig.edgeInset);
        const angle = edge * 90 + (2 * r() - 1) * crackConfig.maxAngle;
        const along = 0.13 + r() * 0.74;
        const y = 900 * along;
        const { left, right } = waterEdges(y);
        const side = { y, angle, edge, extraLength: 90 + crackConfig.sideExtension };
        switch (edge) {
            case 0:
                return { ...side, x: left - sceneLeft };
            case 1:
                return { edge, x: 1120 * along, y: inset, angle };
            case 2:
                return { ...side, x: right - sceneLeft + crackConfig.sideExtension - inset };
            default:
                return { edge, x: 1120 * along, y: 900 - inset, angle };
        }
    });
}

// 静观时给人物留出中间位置，沉底鱼独占下方两排。
export function observationPoint(index: number, count: number, sunk: boolean) {
    if (sunk) {
        const columns = Math.min(6, count);
        const row = Math.floor(index / columns);
        const length = Math.min(columns, count - row * columns);
        return {
            x: bottomTrack.centerX + ((index % columns) - (length - 1) / 2) * 152,
            y: bottomTrack.centerY + (count <= 6 ? -14 : row * 76 - 55),
            direction: row ? -1 : 1,
        };
    }
    const left = index < Math.ceil(count / 2);
    const slot = left ? index : index - Math.ceil(count / 2);
    const sideCount = left ? Math.ceil(count / 2) : Math.floor(count / 2);
    const row = Math.floor(slot / 2);
    const single = sideCount === slot + 1 && slot % 2 === 0;
    return {
        x: orbit.centerX + (left ? -1 : 1) * (single ? 310 : slot % 2 === 0 ? 400 : 220),
        y: orbit.centerY + (row - (Math.ceil(sideCount / 2) - 1) / 2) * 118,
        direction: left ? 1 : -1,
    };
}

// Sample by distance so the shoal keeps its spacing near the turns.
const track = [{ x: orbit.centerX, y: orbit.centerY, d: 0 }];
for (let i = 1; i <= 480; i++) {
    const t = (i * Math.PI) / 240;
    const x = orbit.centerX + orbit.radiusX * Math.sin(t),
        y = orbit.centerY + orbit.radiusY * (1 + (28 / 27) * Math.cos(t) ** 16) * Math.sin(2 * t);
    const last = track[i - 1];
    track.push({ x, y, d: last.d + Math.hypot(x - last.x, y - last.y) });
}
export function position(phase: number, count = 1) {
    // Stagger the two passes through the centre for even-sized shoals.
    if (count % 2 === 0) phase += (Math.cos(phase * 2 * Math.PI) * 0.25) / Math.max(6, count);
    phase = (phase + 1) % 1;
    const distance = (phase % 1) * track.at(-1)!.d;
    const i = track.findIndex((p) => p.d >= distance);
    const a = track[Math.max(0, i - 1)],
        b = track[Math.max(1, i)];
    const f = (distance - a.d) / (b.d - a.d);
    // Switch layers at the two outer turns, away from the portrait.
    const front = b.x > a.x;
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, direction: front ? 1 : -1, front };
}

// A periodic radial displacement gives a seamless loop that can rotate as a whole.
export function waveRing(amplitude: number, frequency: number) {
    const points = Array.from({ length: 160 }, (_, i) => {
        const angle = (2 * Math.PI * i) / 160;
        const radius = 37 + amplitude * Math.sin(frequency * angle);
        return (
            (50 + radius * Math.cos(angle)).toFixed(2) +
            ',' +
            (50 + radius * Math.sin(angle)).toFixed(2)
        );
    });
    return 'M' + points.join(' L') + 'Z';
}

// Two parallel runs joined by semicircles keep opposite swimmers apart.
export function bottomPoint(phase: number, time: number, seed: number) {
    const radius = bottomTrack.turnRadius,
        run = bottomTrack.straightLength,
        half = run + Math.PI * radius;
    const distance = (phase % 1) * half * 2;
    const sign = distance < half ? 1 : -1;
    const along = distance % half;
    const turn = Math.max(0, along - run) / radius;
    const offset = Math.min(run, along) - run / 2 + radius * Math.sin(turn);
    const drift =
        (bottomTrack.bob / 3) *
        (2 * Math.sin(time * 0.84 + seed * 19) + Math.sin(time * 0.43 * seed + seed));
    return {
        x: bottomTrack.centerX + sign * offset,
        y: bottomTrack.centerY - sign * radius * Math.cos(turn) + drift,
        direction: sign * (turn < Math.PI / 2 ? 1 : -1),
    };
}

export function bubbleStyle(text: string) {
    const r = randomFor('bubble:' + text);
    const px = (range: number) => ((r() - 0.5) * 2 * range).toFixed(1) + 'px';
    return {
        '--diameter': sampleRange(r, growthConfig.size).toFixed(1) + 'px',
        '--lag': -r() * 18 + 's',
        '--period': sampleRange(r, growthConfig.driftPeriod) + 's',
        '--x1': px(growthConfig.driftX),
        '--x2': px(growthConfig.driftX),
        '--x3': px(growthConfig.driftX),
        '--y1': px(growthConfig.driftY),
        '--y2': px(growthConfig.driftY),
        '--y3': px(growthConfig.driftY),
    };
}
