import { randomFor } from '../../shared/random.ts';

export const qualities = ['still', 'standard', 'fine'] as const;
export type Quality = (typeof qualities)[number];
export function defaultQuality(): Quality {
    return matchMedia('(prefers-reduced-motion: reduce)').matches ? 'still' : 'standard';
}

// 用宿主实际提供的帧数判断掉帧，不能把主动限帧或切回前台算作卡顿。
export function frameMonitor() {
    let elapsed = 0,
        frames = 0;
    return (delta: number) => {
        if (delta <= 0 || delta > 1000) {
            elapsed = frames = 0;
            return false;
        }
        elapsed += delta;
        frames++;
        if (elapsed < 3000) return false;
        const slow = frames * 1000 < 24 * elapsed;
        elapsed = frames = 0;
        return slow;
    };
}

const random = randomFor('undertide-caustics');
const glints = Array.from({ length: 98 }, () => ({
    x: random() * 330,
    y: random() ** 2 * 27,
    phase: random() * Math.PI * 2,
    length: 2 + random() * 16,
}));
const bubbles = Array.from({ length: 14 }, () => ({
    x: 24 + random() * 263,
    phase: random(),
    radius: 0.48 + random() * 0.95,
}));

const priorX: number[] = [],
    priorY: number[] = [];

// 只绘制低分辨率光影。整页按四分之一边长绘制，文字与角色在其它图层。
export function paintMotion(
    ctx: CanvasRenderingContext2D,
    time: number,
    quality: Quality,
    depth: number,
    light: number,
) {
    const { width, height } = ctx.canvas;
    ctx.clearRect(0, 0, width, height);
    if (quality === 'still') return;
    const fine = quality === 'fine';
    const brightness = Math.max(0.28, 1 - Math.max(0, depth - 1) * 0.075) * light;
    ctx.save();
    const extension = width - 400;
    ctx.translate(extension, 0);
    // 缓慢交错的明暗水流，深处的色块比表层移动得更慢。
    for (let i = -Math.ceil(extension / 57); i < 5; i++) {
        const band = Math.abs(i) % 5;
        const drift = time * (0.2 - band * 0.022);
        const x = 48 + i * 57 + 40 * Math.sin(drift + i * 4);
        const y = height * (0.24 + band * 0.116 + Math.sin(drift * 0.74 + i) * 0.085);
        const wash = ctx.createRadialGradient(x, y, 0, x, y, 70);
        wash.addColorStop(0, i % 2 ? '#00163538' : '#68d5ce1c');
        wash.addColorStop(1, 'transparent');
        ctx.fillStyle = wash;
        ctx.fillRect(x - 70, y - 70, 140, 140);
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = '#fff5c4';
    ctx.lineWidth = 0.48;
    const count = fine ? glints.length : 58;
    for (let tile = 0; tile <= Math.ceil(extension / 330); tile++) {
        for (let i = 0; i < count; i++) {
            const g = glints[i];
            if (tile && g.x - tile * 330 < -extension - 24) continue;
            const t = time * 1.14 + g.phase + tile;
            const x = g.x - tile * 330 + 6 * Math.sin(t * 0.62);
            const y = g.y + 1.3 * Math.cos(t + g.x * 0.1);
            ctx.globalAlpha = Math.min(1, brightness * 0.39 * (0.5 + 0.5 * Math.sin(t)) ** 2);
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x + g.length * 0.5, y + Math.sin(t) * 1.5, x + g.length, y - 0.6);
            ctx.stroke();
        }
    }
    // 相邻的弧线共用端点。隔列连接上下两排，让交点随水流聚散。
    const extraCols = Math.ceil(extension / 23);
    const rows = fine ? 7 : 5;
    for (let row = 0; row < rows; row++) {
        const phase = time * 0.55 + row * 2.3;
        ctx.globalAlpha = Math.min(1, brightness * (0.2 - row * 0.026));
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        for (let i = 0; i < 16 + extraCols; i++) {
            const col = i - extraCols;
            const u = phase + col * 1.83;
            const x = col * 23 + Math.sin(u) * 8;
            const y = 3 + row * 6 + 3 * Math.cos(u * 1.3) + 3 * Math.sin(col + time * 0.4);
            if (i) ctx.quadraticCurveTo(x - 10, y + 6 * Math.cos(u), x, y);
            if (row && (row + col) % 2 === 0) {
                ctx.moveTo(x, y);
                ctx.quadraticCurveTo(x + Math.cos(u) * 6, y - 2, priorX[i], priorY[i]);
            }
            ctx.moveTo(x, y);
            priorX[i] = x;
            priorY[i] = y;
        }
        ctx.stroke();
    }
    if (fine) {
        ctx.strokeStyle = '#c9fffa';
        ctx.lineWidth = 0.36;
        for (const b of bubbles) {
            const v = (b.phase + time * (0.018 + b.radius * 0.012)) % 1;
            const x = b.x + Math.sin(time * 0.83 + b.x) * 3;
            const y = (1 - v) * height;
            ctx.globalAlpha = 0.4 * Math.sin(v * Math.PI);
            ctx.beginPath();
            ctx.arc(x, y, b.radius, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
    ctx.restore();
}
