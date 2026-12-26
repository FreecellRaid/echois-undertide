// 以 PSD 的 1600 × 900 画布为基准。间距随短边缩放，多出的宽度分给四列。
const strips = [
    { left: 76, width: 336, gap: 135, top: true, cut: 350 },
    { left: 443, width: 337, gap: 231, top: false, cut: 330 },
    { left: 806, width: 336, gap: 181, top: true, cut: 320 },
    { left: 1173, width: 336, gap: 136, top: false, cut: 550 },
];

export function sceneLayout(width: number, height: number) {
    const scale = Math.min(width / 1600, height / 900);
    const extra = (width - 1600 * scale) / 4;
    return strips.map(({ left, width: w, gap, top, cut }, i) => {
        const h = height - gap * scale;
        return {
            x: Math.round(left * scale + i * extra),
            y: top ? 0 : Math.round(height - h),
            width: Math.round(w * scale + extra),
            height: Math.round(h),
            cut,
            scale,
        };
    });
}
