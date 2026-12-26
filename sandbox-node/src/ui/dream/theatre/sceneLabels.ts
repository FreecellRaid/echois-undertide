const glyphs = Array.from("※◇◆〇△◢◤＋＃％＆＠？￥ЖΨヲシミロアナ");
const periods = [7.8, 8.6, 7.3, 9.1];
const phases = [0.33, 0.06, 0.77, 0.93];
export function sceneLabels(name: string, time: number) {
    if (!name) return periods.map(() => "等待场景");
    const chars = Array.from(name);
    const counts = periods.map((period, i) => {
        const p = (time / period + phases[i]) % 1;
        return Math.round(
            chars.length * Math.max(0, Math.min(1, (p - 0.1) / 0.21, (0.94 - p) / 0.21)),
        );
    });
    // 任何时刻都保留至少一处可读的场景名。
    if (!counts.includes(chars.length)) counts[counts.indexOf(Math.max(...counts))] = chars.length;
    return counts.map((n, i) =>
        chars
            .map((c, j) =>
                j < n
                    ? c
                    : glyphs[(j * 7 + i * 13 + Math.floor(time * 8) * (i + 3)) % glyphs.length],
            )
            .join(""),
    );
}
