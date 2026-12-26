import { computed, reactive, ref, watch } from "vue";
import type { PanelView } from "../../../composables/panel.ts";
import type { App, WindowKind, WindowLayout } from "./windows.ts";

export const programs = [
    { app: "folder", title: "角色文件夹", icon: "folder" },
    { app: "stage", title: "演出", icon: "monitor" },
    { app: "portrait", title: "角色", icon: "portrait" },
    { app: "clock", title: "梦的指针", icon: "clock" },
    { app: "pet", title: "小眠", icon: "stars" },
    { app: "control", title: "设置", icon: "settings" },
] as const;
type Program = { app: App; title: string; icon: string; actor?: string };
type WindowItem = Program & {
    hidden: boolean;
    index: number;
    layout: WindowLayout;
    speech: WindowLayout;
};
export function useWindows({ viewer, names }: Pick<PanelView, "viewer" | "names">) {
    let minimized: WindowItem[] = [];
    const windows = ref<WindowItem[]>([]);
    // 演出只占一个任务栏项。两个窗体持有同一个 item，独立保存窗口尺寸。
    const panes = computed(() =>
        windows.value.flatMap<{ item: WindowItem; kind: WindowKind; title: string }>((item) =>
            item.app === "stage"
                ? [
                      { item, kind: "stage", title: "场景" },
                      { item, kind: "speech", title: "发言" },
                  ]
                : [{ item, kind: item.app, title: item.title }],
        ),
    );
    // 锁定时关闭窗口只卸载内容，保留层级和几何信息，直到解锁。
    const order = ref<WindowItem[]>([]);
    const locked = ref(false);
    function toggleLock() {
        locked.value = !locked.value;
        if (!locked.value) order.value = order.value.filter((w) => windows.value.includes(w));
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
        let item = order.value.find((w) => w.app === program.app && w.actor === program.actor);
        if (!item) {
            item = reactive({
                ...program,
                hidden: false,
                index: actors.value.length,
                layout: {},
                speech: {},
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
    for (const app of ["clock", "stage", "portrait"]) open(programs.find((p) => p.app === app)!);
    function openActor(actor: string) {
        if (names.value.includes(actor))
            open({ app: "sheet", title: actor + " · 潮汐检定", actor, icon: "book" });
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
        windows,
        panes,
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
