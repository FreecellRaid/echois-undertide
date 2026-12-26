export type Box = { x: number; y: number; w: number; h: number };
export type Area = { w: number; h: number };
export const apps = ["explorer", "diary", "pet", "signal"] as const;
export type App = (typeof apps)[number];

export function defaults({ w, h }: Area) {
    const side = w >= 940;
    const top = h > 610 ? 78 : 16;
    const band = side ? 0 : Math.min(172, Math.max(0, h - 350));
    const width = Math.min(1290, w - 30);
    const left = Math.round((w - width) / 2);
    const space = width - (side ? 216 : 0);
    const log = Math.max(274, Math.round(space * 0.34));
    const height = Math.min(610, h - top - band - 24);
    const right = left + space + 16;
    const base = top + height + 12;
    return {
        explorer: { x: left, y: top, w: space - log - 18, h: height },
        diary: { x: left + space - log, y: top + 24, w: log, h: height - 24 },
        pet: {
            x: side ? right : left,
            y: side ? top + 32 : base,
            w: 200,
            h: side ? Math.min(242, h - 190) : band - 4,
        },
        signal: {
            x: side ? right : left + 218,
            y: side ? top + 48 + Math.min(242, h - 190) : base,
            w: 200,
            h: 126,
        },
    };
}
const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
export function fit(box: Box, area: Area, app: App): Box {
    const main = app === "explorer" || app === "diary";
    const w = clamp(box.w, main ? 270 : 176, area.w);
    const h = clamp(box.h, main ? 265 : app === "pet" ? 154 : 112, area.h);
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
