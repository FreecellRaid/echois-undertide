import { computed, reactive, ref, watch } from "vue";
import type { PanelView } from "../../../composables/panel.ts";
import { layoutKey, packLayout, unpackLayout } from "./savedLayout.ts";
import type { WindowKind, WindowLayout } from "./windows.ts";

export const programs = [
    { app: "folder", title: "角色文件夹", icon: "folder" },
    { app: "stage", title: "演出", icon: "monitor" },
    { app: "portrait", title: "角色", icon: "portrait" },
    { app: "clock", title: "梦的指针", icon: "clock" },
    { app: "pet", title: "小眠", icon: "stars" },
    { app: "control", title: "设置", icon: "settings" },
] as const;
type Program = { app: WindowKind; title: string; icon: string; actor?: string };
type WindowItem = Program & {
    hidden: boolean;
    index: number;
    layout: WindowLayout;
};
function programFor(app: WindowKind, actor?: string): Program {
    if (app === "speech") return { app, title: "发言", icon: "terminal" };
    if (app === "sheet") return { app, title: actor + " · 潮汐检定", actor, icon: "book" };
    const program = programs.find((p) => p.app === app)!;
    return app === "stage" ? { ...program, title: "场景" } : program;
}

export function useWindows({
    viewer,
    names,
    host,
}: Pick<PanelView, "viewer" | "names"> & Partial<Pick<PanelView, "host">>) {
    let minimized: WindowItem[] = [];
    const windows = ref<WindowItem[]>([]);
    // 锁定时关闭窗口只卸载内容，保留层级和几何信息，直到解锁。
    const order = ref<WindowItem[]>([]);
    const locked = ref(false);
    const restoring = ref(false);
    const savingLayout = ref(false);
    async function toggleLock() {
        if (restoring.value || savingLayout.value) return;
        if (locked.value) {
            locked.value = false;
            order.value = order.value.filter((w) => windows.value.includes(w));
            return;
        }
        const who = viewer.value;
        if (host && (!who || who !== host.me)) return;
        locked.value = true;
        if (!host) return;
        const snapshot = packLayout(order.value);
        if (JSON.stringify(snapshot).length > 2048) {
            host.toast("仅本次锁定。布局过大，请解锁并关闭部分窗口后重试");
            return;
        }
        savingLayout.value = true;
        try {
            await host.assign(layoutKey(who), snapshot, "scope");
            if (host.me === who) host.toast("已保存当前观看者的布局");
        } catch {
            if (host.me === who) host.toast("仅本次锁定。布局未保存，请检查沙盒操作权限或稍后重试");
        } finally {
            savingLayout.value = false;
        }
    }
    const top = computed(() =>
        order.value
            .slice()
            .reverse()
            .find((item) => !item.hidden),
    );

    function front(item: WindowItem) {
        item.hidden = false;
        if (!locked.value && order.value.at(-1) !== item)
            order.value = [...order.value.filter((w) => w !== item), item];
    }
    const actors = computed(() => windows.value.filter((w) => w.app === "sheet"));
    function open(program: Program) {
        if (program.app === "stage") {
            show(programFor("stage"));
            show(programFor("speech"));
        } else show(program);
    }
    function show(program: Program) {
        let item = order.value.find((w) => w.app === program.app && w.actor === program.actor);
        if (!item) {
            item = reactive({
                ...program,
                hidden: false,
                index: actors.value.length,
                layout: {},
            });
            order.value.push(item);
        }
        if (!windows.value.includes(item)) windows.value.push(item);
        front(item);
    }
    function remove(item: WindowItem, forget = false) {
        minimized = minimized.filter((w) => w !== item);
        item.hidden = true;
        if (!locked.value || forget) order.value = order.value.filter((w) => w !== item);
        windows.value = windows.value.filter((w) => w !== item);
    }
    function resetDesktop() {
        minimized = [];
        locked.value = false;
        windows.value = [];
        order.value = [];
        // 任务栏按启动顺序排列，桌面上将文件夹和小眠压在场景后面。
        for (const app of ["clock", "stage", "portrait", "folder", "pet"] as const)
            open(programFor(app));
        const [clock, stage, speech, portrait, folder, pet] = windows.value;
        order.value = [folder, pet, stage, clock, portrait, speech];
    }
    resetDesktop();
    if (host)
        watch(
            viewer,
            async (who, previous, cleanup) => {
                if (previous) resetDesktop();
                if (!who) return;
                let active = true;
                restoring.value = true;
                cleanup(() => {
                    active = false;
                    restoring.value = false;
                });
                try {
                    const raw = await host.read(layoutKey(who), "scope");
                    if (!active || who !== host.me) return;
                    const saved = unpackLayout(raw);
                    if (!saved) return;
                    const items = saved
                        .filter(
                            (p) =>
                                (!p.actor || names.value.includes(p.actor)) &&
                                (p.app !== "control" || host.isGM),
                        )
                        .map((p) => ({
                            ...programFor(p.app, p.actor),
                            ...p,
                            hidden: p.hidden || p.app === "control",
                        }));
                    minimized = [];
                    order.value = items;
                    // 设置需要重新读取名单和创建草稿，只恢复几何信息。
                    windows.value = order.value.filter((w) => w.app !== "control");
                    locked.value = true;
                } catch {
                    if (active && who === host.me) host.toast("未能读取桌面布局，已使用默认布局");
                } finally {
                    if (active) restoring.value = false;
                }
            },
            { immediate: true },
        );
    function openActor(actor: string) {
        if (names.value.includes(actor)) open(programFor("sheet", actor));
    }
    watch([viewer, names], ([who, list], [previous]) => {
        for (const item of order.value)
            if (item.actor && (who !== previous || !list.includes(item.actor))) remove(item, true);
    });
    function desktop() {
        const shown = windows.value.filter((w) => !w.hidden);
        if (shown.length) {
            minimized = shown;
            shown.forEach((w) => (w.hidden = true));
        } else {
            for (const w of minimized.length ? minimized : windows.value) w.hidden = false;
            minimized = [];
        }
    }
    return {
        locked,
        toggleLock,
        restoring,
        savingLayout,
        windows,
        order,
        top,
        actors,
        open,
        front,
        remove,
        openActor,
        desktop,
    };
}
