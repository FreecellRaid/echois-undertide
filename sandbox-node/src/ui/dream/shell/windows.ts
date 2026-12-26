export type Box = { x: number; y: number; w: number; h: number };
export type Area = { w: number; h: number };
export const apps = ["folder", "clock", "pet", "stage", "portrait", "control", "sheet"] as const;
export type App = (typeof apps)[number];
export function defaults({ w, h }: Area, index = 0) {
    const center = (width: number, height: number) => ({
        x: Math.max(6, Math.round((w - width) / 2)),
        y: Math.max(6, Math.round((h - height) / 2)),
        w: Math.min(w - 12, width),
        h: Math.min(h - 12, height),
    });
    const right = Math.max(0, w - 246);
    const offset = (index % 5) * 24;
    const sheet = center(Math.min(1060, Math.max(680, w - 350)), Math.min(630, h - 94));
    return {
        control: center(510, 480),
        folder: {
            x: Math.min(135, Math.round(w * 0.11)),
            y: h > 540 ? 110 : 24,
            w: Math.min(480, Math.round(w * 0.62)),
            h: Math.min(310, Math.round(h * 0.64)),
        },
        clock: { x: right, y: 28, w: 214, h: 272 },
        pet: { x: right, y: Math.min(324, h - 225), w: 214, h: 216 },
        stage: { ...center(840, 506), x: Math.max(10, (w - 840 - 270) / 2) },
        portrait: { x: Math.max(8, w - 370), y: 45, w: 332, h: Math.min(600, h - 82) },
        sheet: { ...sheet, x: Math.max(8, sheet.x - 65) + offset, y: sheet.y + offset },
    };
}
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
export function fit(box: Box, area: Area, app: App): Box {
    const main = app === "sheet" || app === "control";
    const w = clamp(box.w, app === "sheet" ? 620 : app === "control" ? 290 : 215, area.w);
    const h = clamp(
        box.h,
        app === "control" ? 320 : main ? 340 : app === "clock" ? 210 : 160,
        area.h,
    );
    return { w, h, x: clamp(box.x, 0, area.w - w), y: clamp(box.y, 0, area.h - h) };
}
export function drag(start: Box, area: Area, app: App, edge: string, dx: number, dy: number): Box {
    if (!edge) return fit({ ...start, x: start.x + dx, y: start.y + dy }, area, app);
    const { x, y, w, h } = start;
    const min = fit({ x: 0, y: 0, w: 0, h: 0 }, area, app);
    const left = edge.includes("w") ? clamp(x + dx, 0, x + w - min.w) : x;
    const top = edge.includes("n") ? clamp(y + dy, 0, y + h - min.h) : y;
    const right = edge.includes("e") ? clamp(x + w + dx, x + min.w, area.w) : x + w;
    const bottom = edge.includes("s") ? clamp(y + h + dy, y + min.h, area.h) : y + h;
    return { x: left, y: top, w: right - left, h: bottom - top };
}
