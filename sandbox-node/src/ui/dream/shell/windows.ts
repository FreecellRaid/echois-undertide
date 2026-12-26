export type Box = { x: number; y: number; w: number; h: number };
export type WindowLayout = { custom?: Box; full?: boolean };
export type Area = { w: number; h: number };
export const apps = ["folder", "clock", "pet", "stage", "portrait", "control", "sheet"] as const;
export type App = (typeof apps)[number];
export type WindowKind = App | "speech";
export function defaults({ w, h }: Area, index = 0) {
    const center = (width: number, height: number) => ({
        x: Math.max(6, Math.round((w - width) / 2)),
        y: Math.max(6, Math.round((h - height) / 2)),
        w: Math.min(w - 12, width),
        h: Math.min(h - 12, height),
    });
    const left = Math.min(100, Math.round(w * 0.055));
    const right = Math.round(w * 0.123);
    const top = Math.round(h * 0.045);
    const bottom = h - Math.round(h * 0.035);
    const speechHeight = Math.round(h * 0.375);
    const speechRight = Math.round(w * 0.993);
    const speechLeft = Math.round(w * 0.559);
    const side = Math.max(215, Math.round(Math.min(w * 0.208, h * 0.35)));
    const offset = (index % 5) * 24;
    const sheet = center(Math.min(1060, Math.max(680, w - 350)), Math.min(630, h - 94));
    return {
        control: center(510, 480),
        folder: { x: 0, y: h - 310, w: 480, h: 310 },
        clock: { x: w - side, y: 0, w: side, h: side - 5 },
        pet: { x: w - side, y: Math.round(h * 0.525), w: side, h: side },
        stage: { x: left, y: top, w: w - left - right, h: bottom - top },
        speech: {
            x: speechLeft,
            y: h - speechHeight,
            w: speechRight - speechLeft,
            h: speechHeight,
        },
        portrait: { x: 0, y: Math.round(h * 0.42), w: side, h: side + 7 },
        sheet: { ...sheet, x: Math.max(8, sheet.x - 65) + offset, y: sheet.y + offset },
    };
}
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
export function fit(box: Box, area: Area, app: WindowKind): Box {
    const main = app === "sheet" || app === "control";
    const w = clamp(box.w, app === "sheet" ? 620 : app === "control" ? 290 : 215, area.w);
    const h = clamp(
        box.h,
        app === "control" ? 320 : main ? 340 : app === "clock" ? 210 : app === "speech" ? 112 : 160,
        area.h,
    );
    return { w, h, x: clamp(box.x, 0, area.w - w), y: clamp(box.y, 0, area.h - h) };
}
export function drag(
    start: Box,
    area: Area,
    app: WindowKind,
    edge: string,
    dx: number,
    dy: number,
): Box {
    if (!edge) return fit({ ...start, x: start.x + dx, y: start.y + dy }, area, app);
    const { x, y, w, h } = start;
    const min = fit({ x: 0, y: 0, w: 0, h: 0 }, area, app);
    const left = edge.includes("w") ? clamp(x + dx, 0, x + w - min.w) : x;
    const top = edge.includes("n") ? clamp(y + dy, 0, y + h - min.h) : y;
    const right = edge.includes("e") ? clamp(x + w + dx, x + min.w, area.w) : x + w;
    const bottom = edge.includes("s") ? clamp(y + h + dy, y + min.h, area.h) : y + h;
    return { x: left, y: top, w: right - left, h: bottom - top };
}
