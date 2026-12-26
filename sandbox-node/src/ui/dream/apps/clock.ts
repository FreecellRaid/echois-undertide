function ticks(pointer: number) {
    return Math.max(0, Math.trunc(pointer) || 0);
}

export function wallpaperShade(pointer: number) {
    return Math.min(12, ticks(pointer)) * 0.06;
}

export function dreamTime(pointer: number) {
    const tick = ticks(pointer);
    return {
        hour: tick === 0 ? 0 : ((tick - 1) % 12) + 1,
        phase: ["涟漪", "退潮", "倒灌", "沉没"][Math.min(3, Math.floor(tick / 3))],
    };
}

// 每行三位，从高位到低位对应三个像素。
const digits = [
    [7, 5, 5, 5, 7],
    [2, 6, 2, 2, 7],
    [7, 1, 7, 4, 7],
    [7, 1, 7, 1, 7],
    [5, 5, 7, 1, 1],
    [7, 4, 7, 1, 7],
    [7, 4, 7, 5, 7],
    [7, 1, 2, 2, 2],
    [7, 5, 7, 5, 7],
    [7, 5, 7, 1, 7],
];
const ink = "#352958";
const step = Math.PI / 6;
const radiusMax = 27;
export const dialSize = radiusMax * 2 + 1;
export function drawClock(ctx: CanvasRenderingContext2D, hour: number) {
    ctx.clearRect(0, 0, dialSize, dialSize);
    ctx.save();
    ctx.translate(radiusMax, radiusMax);
    // 在低分辨率网格上绘制表圈和顺时针扫过的扇区，保留像素台阶。
    for (let y = -radiusMax; y <= radiusMax; y++) {
        for (let x = -radiusMax; x <= radiusMax; x++) {
            const radius = Math.round(Math.hypot(x, y));
            if (radius > radiusMax) continue;
            const angle = (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI);
            if (radius === radiusMax || radius === radiusMax - 4) ctx.fillStyle = ink;
            else if (radius > radiusMax - 4)
                ctx.fillStyle = x + y < -10 ? "#faf5ff" : x + y < 12 ? "#c6b0ff" : "#8873c5";
            else if (hour > 0 && angle <= hour * step)
                ctx.fillStyle = radius >= radiusMax - 6 ? "#418cb4" : "#80e4eb";
            else ctx.fillStyle = radius >= radiusMax - 6 ? "#e7dafe" : "#fff6ef";
            ctx.fillRect(x, y, 1, 1);
        }
    }
    ctx.fillStyle = ink;
    for (let n = 1; n <= 12; n++) {
        const label = String(n);
        const left = Math.round(18 * Math.sin(n * step)) - (label.length * 2 - 1);
        const top = Math.round(-18 * Math.cos(n * step)) - 2;
        [...label].forEach((digit, i) => {
            digits[Number(digit)].forEach((row, y) => {
                for (let x = 0; x < 3; x++)
                    if (row & (4 >> x)) ctx.fillRect(left + i * 4 + x, top + y, 1, 1);
            });
        });
    }
    for (const size of [3, 1]) {
        ctx.fillStyle = size === 3 ? ink : "#ff6499";
        const offset = Math.floor(size / 2);
        for (let i = -4; i <= 12; i++) {
            ctx.fillRect(
                Math.round(i * Math.sin(hour * step)) - offset,
                Math.round(-i * Math.cos(hour * step)) - offset,
                size,
                size,
            );
        }
    }
    ctx.fillStyle = ink;
    ctx.fillRect(-2, -2, 5, 5);
    ctx.fillStyle = "#ffda72";
    ctx.fillRect(-1, -1, 3, 3);
    ctx.restore();
}
