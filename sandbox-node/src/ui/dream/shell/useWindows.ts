import { computed, reactive, ref, watch } from "vue";
import type { PanelView } from "../../../composables/panel.ts";
import type { App, WindowKind } from "./windows.ts";

export const programs = [
    { app: "folder", title: "角色文件夹", icon: "folder" },
    { app: "stage", title: "演出", icon: "monitor" },
    { app: "portrait", title: "角色", icon: "portrait" },
    { app: "clock", title: "梦的指针", icon: "clock" },
    { app: "pet", title: "小眠", icon: "stars" },
    { app: "control", title: "设置", icon: "settings" },
] as const;
type WindowItem = { app: App; title: string; icon: string; actor?: string; hidden: boolean };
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
    const order = ref<WindowItem[]>([]);
    const top = computed(() =>
        order.value
            .slice()
            .reverse()
            .find((item) => !item.hidden),
    );

    function front(item: WindowItem) {
        item.hidden = false;
        if (order.value.at(-1) !== item)
            order.value = [...order.value.filter((w) => w !== item), item];
    }
    function open(program: Omit<WindowItem, "hidden">) {
        let item = windows.value.find((w) => w.app === program.app && w.actor === program.actor);
        if (!item) {
            item = reactive({ ...program, hidden: false });
            windows.value.push(item);
        }
        front(item);
    }
    function remove(item: WindowItem) {
        minimized = minimized.filter((w) => w !== item);
        order.value = order.value.filter((w) => w !== item);
        windows.value = windows.value.filter((w) => w !== item);
    }
    for (const app of ["clock", "pet", "folder", "stage", "portrait"])
        open({ ...programs.find((p) => p.app === app)! });
    // 任务栏保留启动顺序，梦钟叠在演出上方。
    front(windows.value[0]);
    const actors = computed(() => windows.value.filter((w) => w.app === "sheet"));
    function openActor(actor: string) {
        if (names.value.includes(actor))
            open({ app: "sheet", title: actor + " · 潮汐检定", actor, icon: "book" });
    }
    watch([viewer, names], ([who, list], [previous]) => {
        for (const item of actors.value)
            if (who !== previous || !list.includes(item.actor!)) remove(item);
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
    return { windows, panes, order, top, actors, open, front, remove, openActor, desktop };
}
