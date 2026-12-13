import { randomFor } from './geometry.js';

const width = 1120,
    height = 900;
const clamp = (v) => Math.max(0, Math.min(1, v));
function noiseField(r) {
    const samples = Float32Array.from({ length: 65536 }, () => r() - 0.5);
    return (x, y) => {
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

// Paint the paper grain, uneven wash and the distant seabed once per depth change.
export function paintSea(canvas, depth) {
    const ctx = canvas.getContext('2d');
    const r = randomFor('undertide'),
        noise = noiseField(r);
    const image = ctx.createImageData(width, height);
    const dark = clamp((depth - 1) / 9);
    for (let y = 0; y < height; y++) {
        const v = y / height;
        for (let x = 0; x < width; x++) {
            const u = x / width;
            const grain = r() - 0.5;
            const waves =
                noise(x / 110, y / 54) * 0.55 +
                noise(x / 43, y / 21) * 0.3 +
                noise(x / 11, y / 6) * 0.15;
            const edge =
                1 - Math.pow(Math.abs(u * 2 - 1), 3.4) - Math.pow(Math.abs(v * 2 - 1), 3.4);
            const alpha = clamp((edge - 0.1 + waves * 0.52 + grain * 0.09) / 0.34);
            const ray = noise((x + y * 0.32) / 52, 1) * Math.max(0, 1 - v);
            const light = clamp(
                0.94 - v * 0.87 + waves * 0.18 + ray * 0.24 - dark * 0.32 + grain * 0.09,
            );
            const i = 4 * (y * width + x);
            image.data[i] = 19 + 167 * light;
            image.data[i + 1] = 46 + 171 * light - dark * 13;
            image.data[i + 2] = 57 + 143 * light;
            image.data[i + 3] = Math.round(alpha * 255);
        }
    }
    ctx.putImageData(image, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    for (let layer = 0; layer < 4; layer++) {
        ctx.fillStyle = 'rgba(8,31,38,.24)';
        ctx.beginPath();
        for (let x = 0; x <= width; x += 5) {
            const y =
                720 +
                layer * 32 +
                noise(x / 180, layer) * 78 +
                noise(x / 34, layer) * 18 -
                120 * Math.pow(Math.abs(x / 560 - 1), 3);
            ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.fill();
    }
    for (let i = 0; i < 190; i++) {
        const x = r() * 1120,
            y = 800 + r() * 76,
            h = 20 + r() * 135;
        const bend = r() * 65 - 32;
        ctx.fillStyle = 'rgba(15,33,35,.33)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + 17, y - h * 0.45, x + bend - 20, y - h * 0.8, x + bend, y - h);
        ctx.quadraticCurveTo(x + bend - 12, y - h * 0.6, x - 5, y);
        ctx.fill();
    }
    for (let i = 0; i < 500; i++) {
        const x = r() * 1120,
            y = 65 + Math.pow(r(), 2) * 120;
        ctx.strokeStyle = 'rgba(255,251,215,' + r() * 0.35 + ')';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 15, y + r() * 6, x + r() * 75, y - 3);
        ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
}

const random = randomFor('plankton');
const dust = Array.from({ length: 175 }, () => ({
    x: random() * 970,
    y: random() * 740,
    size: 0.35 + random() * 1.8,
}));
export function lightWater(ctx, lights, time, intensity, pointer) {
    ctx.clearRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'lighter';
    for (const { x, y, weight } of lights) {
        const source = 560 + (x - 560) * 0.6 + Math.sin(time * 0.4 + x * 0.003) * 32;
        const beam = ctx.createLinearGradient(0, 80, 0, y + 50);
        beam.addColorStop(0, 'rgba(255,251,204,0)');
        beam.addColorStop(0.26, 'rgba(255,243,176,.10)');
        beam.addColorStop(1, 'rgba(255,235,153,0)');
        ctx.globalAlpha = clamp(weight * intensity);
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(source - 14, 80);
        ctx.lineTo(source + 17, 80);
        ctx.lineTo(x + 78, y + 50);
        ctx.lineTo(x - 78, y + 50);
        ctx.fill();
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 104);
        glow.addColorStop(0, 'rgba(255,226,139,.29)');
        glow.addColorStop(1, 'rgba(255,226,139,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(x - 104, y - 104, 208, 208);
    }
    ctx.fillStyle = '#fff5bd';
    for (const p of dust) {
        const y = 790 - ((p.y + time * p.size * (3 + pointer * 0.25)) % 700);
        ctx.globalAlpha = 0.32 + 0.24 * Math.sin(time + p.x);
        ctx.beginPath();
        ctx.arc(77 + p.x + Math.sin(p.y + time * 0.3) * 12, y, p.size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
}
