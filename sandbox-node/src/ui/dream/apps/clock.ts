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

const ink = "#352958";
const step = Math.PI / 6;
const radiusMax = 17;
const rim = radiusMax - 3;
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
            if (radius === radiusMax || radius === rim) ctx.fillStyle = ink;
            else if (radius > rim)
                ctx.fillStyle = x + y < -6 ? "#faf5ff" : x + y < 8 ? "#c6b0ff" : "#8873c5";
            else if (hour > 0 && angle <= hour * step)
                ctx.fillStyle = radius >= rim - 1 ? "#418cb4" : "#80e4eb";
            else ctx.fillStyle = radius >= rim - 1 ? "#e7dafe" : "#fff6ef";
            ctx.fillRect(x, y, 1, 1);
        }
    }
    ctx.fillStyle = ink;
    // 四个主刻度向内多一格，斜向刻度各占一个像素。
    for (let n = 0; n < 12; n++) {
        const x = Math.round(12 * Math.sin(n * step));
        const y = Math.round(-12 * Math.cos(n * step));
        ctx.fillRect(x, y, 1, 1);
        if (n % 3 === 0) ctx.fillRect(x - Math.sign(x), y - Math.sign(y), 1, 1);
    }
    for (const size of [3, 1]) {
        ctx.fillStyle = size === 3 ? ink : "#ff6499";
        const offset = Math.floor(size / 2);
        for (let i = -3; i <= 8; i++) {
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
