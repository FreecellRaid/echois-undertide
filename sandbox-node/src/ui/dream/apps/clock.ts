export function dreamTime(pointer: number) {
    const tick = Math.max(0, Math.trunc(pointer) || 0);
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
export function drawClock(ctx: CanvasRenderingContext2D, hour: number) {
    ctx.clearRect(0, 0, 65, 65);
    ctx.save();
    ctx.translate(32, 32);
    // 在低分辨率网格上绘制表圈和顺时针扫过的扇区，保留像素台阶。
    for (let y = -32; y <= 32; y++) {
        for (let x = -32; x <= 32; x++) {
            const radius = Math.round(Math.hypot(x, y));
            if (radius > 32) continue;
            const angle = (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI);
            if (radius === 32 || radius === 28) ctx.fillStyle = ink;
            else if (radius > 28)
                ctx.fillStyle = x + y < -10 ? "#faf5ff" : x + y < 12 ? "#c6b0ff" : "#8873c5";
            else if (hour > 0 && angle <= hour * step)
                ctx.fillStyle = radius >= 26 ? "#418cb4" : "#80e4eb";
            else ctx.fillStyle = radius >= 26 ? "#e7dafe" : "#fff6ef";
            ctx.fillRect(x, y, 1, 1);
        }
    }
    ctx.fillStyle = ink;
    for (let n = 1; n <= 12; n++) {
        const label = String(n);
        const left = Math.round(22 * Math.sin(n * step)) - (label.length * 2 - 1);
        const top = Math.round(-22 * Math.cos(n * step)) - 2;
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
        for (let i = -4; i <= 16; i++) {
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
