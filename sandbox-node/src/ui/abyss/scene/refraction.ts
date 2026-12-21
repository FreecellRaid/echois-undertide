import { randomFor } from '../../shared/random.ts';

// 切口固定，只改变横向位移，避免每帧重排产生闪烁。
export const margin = 18;
export function slices(height: number) {
    const random = randomFor('undertide-refraction');
    const bands = [];
    for (let y = 0; y < height; ) {
        const size = Math.min(height - y, 2 + Math.floor(random() * 15));
        const amplitude = 1 + random() * 7;
        const frequency = (2 * Math.PI) / (3 + random() * 9);
        const phase = random() * 2 * Math.PI;
        bands.push({
            y,
            size,
            offset(time: number) {
                const swell = Math.sin(y / 65 + time * 0.91) * 3;
                const wave = Math.sin(phase + time * frequency);
                // 偶尔经过一小片强折射区。
                const crest = Math.max(0, Math.cos(y / 92 - time * 0.63)) ** 32;
                return swell + wave * (amplitude * 0.63 + crest * 9);
            },
        });
        y += size;
    }
    return bands;
}

export function refract(
    ctx: CanvasRenderingContext2D,
    source: HTMLCanvasElement,
    bands: ReturnType<typeof slices>,
    time: number,
    fine: boolean,
) {
    const { width, height } = ctx.canvas;
    ctx.clearRect(0, 0, width, height);
    for (let i = 0; i < bands.length; i += fine ? 1 : 2) {
        const band = bands[i];
        const h = band.size + (fine ? 0 : (bands[i + 1]?.size ?? 0));
        ctx.drawImage(source, margin - band.offset(time), band.y, width, h, 0, band.y, width, h);
    }
}
