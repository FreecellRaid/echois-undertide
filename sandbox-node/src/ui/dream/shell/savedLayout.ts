import { apps, type WindowKind, type WindowLayout } from "./windows.ts";
import fields from "../../../resources/fields.json" with { type: "json" };

export type Placement = {
    app: WindowKind;
    actor?: string;
    hidden: boolean;
    index: number;
    layout: WindowLayout;
};

export function layoutKey(viewer: string) {
    // EI 用点分隔路径。让每个观看者只写自己的单个沙盒变量。
    return (
        "梦境布局_" +
        viewer.replace(/[^\p{L}\p{N}]/gu, (c) => "_" + c.codePointAt(0)!.toString(16) + "_")
    );
}

export function packLayout(order: Placement[]) {
    // 数组顺序即叠放顺序。未手动调整的窗口仍按新视口计算默认位置。
    return {
        v: 1,
        windows: order.map(({ app, actor, hidden, index, layout }) => {
            const box = layout.custom;
            return [
                actor ? "sheet:" + actor : app,
                Number(hidden) + (layout.full ? 2 : 0),
                index,
                ...(box ? [box.x, box.y, box.w, box.h].map(Math.round) : []),
            ];
        }),
    };
}

export function unpackLayout(value: unknown): Placement[] | undefined {
    if (value == null || value === fields.missingValue || value === "??" || value === "") return;
    const data = value as { v: number; windows: unknown[] };
    if (data.v !== 1 || !Array.isArray(data.windows)) throw new Error("布局格式无效");
    const seen = new Set<string>();
    return data.windows.map((row) => {
        if (!Array.isArray(row) || (row.length !== 3 && row.length !== 7))
            throw new Error("窗口格式无效");
        const [key, flags, index, x, y, w, h] = row;
        if (
            typeof key !== "string" ||
            seen.has(key) ||
            !row.slice(1).every(Number.isSafeInteger) ||
            flags < 0 ||
            flags > 3 ||
            index < 0 ||
            (row.length === 7 && (w <= 0 || h <= 0))
        )
            throw new Error("窗口数据无效");
        seen.add(key);
        const actor = key.startsWith("sheet:") ? key.slice(6) : undefined;
        const app = actor
            ? "sheet"
            : [...apps, "speech" as const].find((a) => a !== "sheet" && a === key);
        if (!app) throw new Error("未知窗口");
        return {
            app,
            actor,
            index,
            hidden: Boolean(flags & 1),
            layout: {
                full: Boolean(flags & 2),
                custom: row.length === 7 ? { x, y, w, h } : undefined,
            },
        };
    });
}
