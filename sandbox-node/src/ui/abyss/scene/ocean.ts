import type { Quality } from './waterMotion.ts';
import { randomFor } from '../../shared/random.ts';
import { sceneLeft, waterConfig, lightConfig, minnowConfig } from '../config.ts';
import { waterEdges, position, sampleRange } from './geometry.ts';

const width = 1600;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
function noiseField(r: () => number) {
    const samples = Float32Array.from({ length: 65536 }, () => r() - 0.5);
    return (x: number, y: number) => {
        const i = Math.floor(x),
            j = Math.floor(y);
        const u = x - i,
            v = y - j;
        const k = (j & 255) * 256 + (i & 255);
        return (
            (samples[k] * (1 - u) + samples[(k + 1) & 65535] * u) * (1 - v) +
            (samples[(k + 256) & 65535] * (1 - u) + samples[(k + 257) & 65535] * u) * v
        );
    };
}

// 低频色块只需四分之一边长。复用噪声场，改变梦境深度时不重建纹理。
const noise = noiseField(randomFor('undertide'));

export function washPixels(image: ImageData, depth: number, padding = 0) {
    const { height, data } = image;
    // 以原 16:9 画布左边为零点，扩展区采样负坐标，保持原海域纹理和渐隐位置。
    const extension = image.width * 4 - width - padding;
    const [red, green, blue] = waterConfig.deep;
    const [dr, dg, db] = waterConfig.surface.map((v, i) => v - waterConfig.deep[i]);
    const dark = clamp((depth - 1) / 9);
    for (let row = 0; row < height; row++) {
        const v = row / height,
            y = row * 4;
        const { right } = waterEdges(row, height);
        const base = (1 - v) ** waterConfig.falloff * (0.92 - dark * 0.38);
        for (let col = 0; col < image.width; col++) {
            const x = col * 4 - extension;
            const waves =
                noise(x / 110, y / 54) * 0.55 +
                noise(x / 43, y / 21) * 0.3 +
                noise(x / 11, y / 6) * 0.15;
            const opacity = clamp((right - x) / waterConfig.fadeRight + waves * 0.52);
            const alpha = opacity * opacity * (3 - 2 * opacity) * clamp((right + 14 - x) / 160);
            const ray = noise((x + y * 0.2) / 110, 1) * (1 - v);
            const light = clamp(base + waves * 0.11 + ray * 0.095);
            const i = 4 * (row * image.width + col);
            data[i] = red + dr * light;
            data[i + 1] = green + dg * light - dark * 7;
            data[i + 2] = blue + db * light - dark * 10;
            data[i + 3] = Math.round(alpha * 255);
        }
    }
}

function paperGrain(ctx: CanvasRenderingContext2D) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 192;
    const brush = tile.getContext('2d')!;
    const image = brush.createImageData(tile.width, tile.height);
    const r = randomFor('paper');
    for (let i = 0; i < image.data.length; i += 4) {
        const value = r() - 0.5;
        image.data.fill(value > 0 ? 255 : 0, i, i + 3);
        image.data[i + 3] = Math.abs(value) * waterConfig.grain * 255;
    }
    brush.putImageData(image, 0, 0);
    return ctx.createPattern(tile, 'repeat')!;
}

let wash: HTMLCanvasElement | undefined;
let paper: CanvasPattern | undefined;
export function paintSea(canvas: HTMLCanvasElement, depth: number, padding = 0) {
    const { height, width: fullWidth } = canvas;
    const washWidth = fullWidth / 4;
    const extension = fullWidth - width - padding;
    const ctx = canvas.getContext('2d')!;
    wash ??= document.createElement('canvas');
    if (wash.width !== washWidth) wash.width = washWidth;
    const rows = Math.ceil(height / 4);
    if (wash.height !== rows) wash.height = rows;
    const brush = wash.getContext('2d')!;
    const pixels = brush.createImageData(washWidth, rows);
    washPixels(pixels, depth, padding);
    brush.putImageData(pixels, 0, 0);
    ctx.clearRect(0, 0, fullWidth, height);
    ctx.drawImage(wash, 0, 0, fullWidth, height);
    ctx.save();
    ctx.translate(extension, 0);
    // 用原尺寸纸纹和水面细线覆盖放大的色块，右侧纸面仍透明。
    ctx.globalCompositeOperation = 'source-atop';
    paper ??= paperGrain(ctx);
    ctx.fillStyle = paper;
    ctx.fillRect(-extension, 0, fullWidth, height);
    const r = randomFor('ripples');
    for (let i = 0; i < waterConfig.rippleCount * (fullWidth / width); i++) {
        const x = i < waterConfig.rippleCount ? r() * width : -r() * extension,
            y = Math.pow(r(), 2) * 100;
        ctx.strokeStyle = 'rgba(255,251,215,' + r() * 0.24 + ')';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 15, y + r() * 6, x + r() * 82, y - 3);
        ctx.stroke();
    }
    ctx.restore();
}

const random = randomFor('plankton');
const dust = Array.from({ length: waterConfig.dustCount }, () => ({
    x: random() * 1130,
    y: random(),
    size: 0.35 + random() * 1.8,
}));

// All shafts pivot around the same point above the portrait.
const shafts = Array.from({ length: lightConfig.beamCount }, () => ({
    phase: random() * Math.PI * 2,
    slope: ((random() * 2 - 1) * lightConfig.spread * Math.PI) / 180,
    spread: 18 + random() * 54,
    length: 410 + random() * 460,
    fade: 0.037 + random() * 0.09,
}));
export function lightWater(
    ctx: CanvasRenderingContext2D,
    origin: number,
    angle: number,
    time: number,
    intensity: number,
    padding = 0,
) {
    const height = ctx.canvas.height;
    ctx.clearRect(0, 0, width + padding * 2, height);
    ctx.globalCompositeOperation = 'lighter';
    if (intensity > 0) {
        for (const shaft of shafts) {
            ctx.save();
            ctx.translate(origin + padding, lightConfig.sourceY);
            ctx.rotate(angle + shaft.slope + Math.sin(time * 0.18 + shaft.phase) * 0.025);
            const swell = Math.sin(shaft.phase * 2 + time * 0.73);
            ctx.scale(shaft.spread * (1 + 0.14 * swell), shaft.length * (height / 900));
            const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
            glow.addColorStop(0, lightConfig.sourceColor);
            glow.addColorStop(0.5, 'rgba(209,249,240,.42)');
            glow.addColorStop(1, 'rgba(176,235,244,0)');
            ctx.fillStyle = glow;
            ctx.globalAlpha = clamp(
                shaft.fade * intensity * lightConfig.intensity * (1 + 0.32 * swell),
            );
            ctx.fillRect(-1, 0, 2, 1);
            ctx.restore();
        }
    }
    ctx.globalCompositeOperation = 'source-over';
}

export function paintDust(
    ctx: CanvasRenderingContext2D,
    time: number,
    pointer: number,
    quality: Quality,
) {
    const height = ctx.canvas.height;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#fff5bd';
    const count =
        quality === 'fine'
            ? dust.length
            : Math.floor(dust.length * (quality === 'still' ? 0.25 : 0.65));
    for (let i = 0; i < count; i++) {
        const p = dust[i];
        const y = height - ((p.y * height + time * p.size * (3 + pointer * 0.25)) % height);
        const { right } = waterEdges(y, height);
        const x = 151 + p.x + Math.sin(p.y * 900 + time * 0.3) * 12;
        ctx.globalAlpha =
            (0.26 + 0.19 * Math.sin(time + p.x)) * clamp((right - x) / waterConfig.fadeRight);
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
}

export function minnowCounts(count: number, [min, max] = minnowConfig.countPerGroup) {
    const sizes = Array.from({ length: max - min + 1 }, (_, i) => min + i);
    const groups: number[] = [];
    for (let i = 0; i < count; i++) {
        // 轨迹首尾相接。只有两种数量且间隔数为奇数时，优先与前一组错开。
        const choices = sizes.filter(
            (n) => n !== groups[i - 1] && (sizes.length < 3 || i !== count - 1 || n !== groups[0]),
        );
        groups.push(choices[Math.floor(Math.random() * choices.length)] ?? min);
    }
    return groups;
}

function createMinnows(count: number) {
    return minnowCounts(count).flatMap((size, group) =>
        Array.from({ length: size }, () => ({
            offset: (group + 0.5 + (random() - 0.5) * 0.24) / count,
            dy: (random() * 2 - 1) * minnowConfig.spreadY,
            size: sampleRange(random, minnowConfig.scale),
        })),
    );
}

// 仅在心境鱼位数量改变时重新生成，静观、暂停和逐帧绘制都沿用原鱼群。
let groupCount = 0;
let minnows: ReturnType<typeof createMinnows> = [];
export function swim(
    back: CanvasRenderingContext2D,
    front: CanvasRenderingContext2D,
    phase: number,
    count: number,
    time: number,
) {
    const height = front.canvas.height;
    front.clearRect(0, 0, width, height);
    if (!count) return;
    if (count !== groupCount) {
        minnows = createMinnows(count);
        groupCount = count;
    }
    front.fillStyle = back.fillStyle = minnowConfig.color;
    for (let i = 0; i < minnows.length; i++) {
        const m = minnows[i];
        const t = phase + m.offset;
        const point = position(t, count);
        const next = position(t + 0.002, count);
        const ctx = point.front ? front : back;
        ctx.save();
        ctx.translate(
            sceneLeft + point.x,
            point.y + (height - 900) / 2 + m.dy + Math.sin(time * 1.6 + i) * 5,
        );
        ctx.rotate(Math.atan2(next.y - point.y, next.x - point.x));
        ctx.scale(m.size, m.size);
        ctx.globalAlpha = clamp(0.75 * m.size);
        ctx.beginPath();
        ctx.moveTo(-7, 0);
        ctx.quadraticCurveTo(1, -6, 11, 0);
        ctx.quadraticCurveTo(1, 6, -7, 0);
        ctx.lineTo(-13, -4);
        ctx.lineTo(-12 + Math.sin(time * 4 + i) * 2, 0);
        ctx.lineTo(-13, 4);
        ctx.fill();
        ctx.restore();
    }
}
