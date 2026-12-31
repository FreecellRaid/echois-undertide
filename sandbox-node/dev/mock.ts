import { decodeMoodTable, stateLabels, dryingSteps, canWind } from "@undertide/core";
import { fixture } from "./fixture";

type Variables = Record<string, EIJson>;
const clone = <T>(value: T) => structuredClone(value);

function segments(path: string) {
    const parts = path.split(".");
    if (parts.some((key) => !key || ["__proto__", "constructor", "prototype"].includes(key))) {
        throw Object.assign(new Error(path), { code: "INVALID_PATH", path });
    }
    return parts;
}

function rowIndex(rows: EIJson[], key: string) {
    if (/^[1-9]\d*$/.test(key)) return Number(key) - 1;
    return rows.findIndex(
        (row) =>
            row &&
            typeof row === "object" &&
            !Array.isArray(row) &&
            String(Object.values(row)[0]) === key,
    );
}

function lookup(root: EIJson, parts: string[]) {
    let value: EIJson | undefined = root;
    for (const key of parts) {
        if (!value || typeof value !== "object") return undefined;
        value = Array.isArray(value)
            ? value[rowIndex(value, key)]
            : Object.hasOwn(value, key)
              ? value[key]
              : undefined;
    }
    return value;
}

function write(root: Variables, path: string, value: EIJson) {
    const parts = segments(path);
    const key = parts.pop()!;
    const parent = lookup(root, parts);
    const invalid = () => Object.assign(new Error(path), { code: "INVALID_PATH", path });
    if (!parent || typeof parent !== "object") throw invalid();
    if (Array.isArray(parent)) {
        const i = rowIndex(parent, key);
        if (i < 0 || i >= parent.length) {
            if (value === null) return;
            throw invalid();
        }
        if (value === null) parent.splice(i, 1);
        else parent[i] = clone(value);
    } else {
        parent[key] = clone(value);
    }
}

export function installMock() {
    if (window.EI) return;
    const state = { scope: clone(fixture.local), db: clone(fixture.global) };
    const now = {
        players: fixture.players,
        npcs: fixture.npcs,
        all: [...fixture.players, ...fixture.npcs],
    };
    const cards = clone(fixture.cards);
    const params = new URLSearchParams(location.search);
    const portrait = import.meta.env.MODE === "dream" ? params.get("portrait") : null;
    if (portrait === "empty" || portrait === "alias") {
        for (const card of Object.values(cards)) {
            for (const mood of card.心境表) if (mood.状态 === "湿格") mood.状态 = "正常";
        }
        cards["阿遥"].显示名称 = "旅人";
    }
    if (import.meta.env.MODE === "dream") {
        const actor = params.get("infiltration");
        if (actor && fixture.players.includes(actor)) {
            for (const mood of cards[actor].心境表.slice(0, 3)) mood.状态 = "湿格";
        }
    }
    const examples = import.meta.glob<string>(
        "../../local/assets/images/dream-scene-example.{png,webp}",
        {
            eager: true,
            query: "?url",
            import: "default",
        },
    );
    const presets: Variables = {
        当前: {
            观看者: fixture.me,
            发言者: "阿遥",
            角色: portrait === "empty" ? [] : ["阿遥"],
            场景名: "潮声站台",
            场景图: import.meta.env.MODE === "dream" ? (Object.values(examples)[0] ?? "") : "",
            消息: "你听见了吗？末班车正从海底开过来。",
        },
        角色: { 玩家: now.players, ...cards },
    };
    const get = (path: string, scope: EIScope = "scope") => {
        const parts = segments(path);
        return lookup(Object.hasOwn(presets, parts[0]) ? presets : state[scope], parts);
    };
    const listeners = new Set<() => void>();
    if (import.meta.env.MODE === "dream" && params.get("morph") === "1") {
        const station =
            Object.values(examples)[0] ?? new URL("./dream-portrait.svg", import.meta.url).href;
        const beacon = new URL("./dream-light.svg", import.meta.url).href;
        write(presets, "当前.场景图", station);
        let night = false;
        window.setInterval(() => {
            night = !night;
            write(presets, "当前.场景名", night ? "暮色灯塔" : "潮声站台");
            write(presets, "当前.场景图", night ? beacon : station);
            for (const notify of listeners) notify();
        }, 4500);
    }
    let design = document
        .querySelector<HTMLMetaElement>('meta[name="ei-design-size"]')
        ?.content.split("x")
        .map(Number);
    const viewport = () => ({
        w: innerWidth,
        h: innerHeight,
        fit: design ? Math.min(innerWidth / design[0], innerHeight / design[1]) : 1,
        scale: 1,
        dpr: devicePixelRatio,
    });
    const resize = () =>
        document.documentElement.style.setProperty("--ei-fit", String(viewport().fit));
    window.addEventListener("resize", resize);
    resize();

    // 本地预览仅模拟布局跨刷新保存。角色数据和其他房间变量仍随刷新重置。
    const isLayout = (key: string) =>
        import.meta.env.MODE === "dream" && key.startsWith("梦境布局_");
    const mock = {
        version: 2,
        libs: {},
        ready: Promise.resolve(),
        async loadFont(name) {
            const size = /^WenQuanYi_Bitmap_Song_(13|16)px$/.exec(name)?.[1];
            if (!size) throw new Error("INVALID_SRC");
            const family = "DreamLocalSong";
            const font = new FontFace(
                family,
                `local("WenQuanYi Bitmap Song ${size}px"), local("WenQuanYiBitmapSong${size}px"), local("文泉驿点阵宋体${size}px")`,
            );
            document.fonts.add(await font.load());
            return '"' + family + '"';
        },
        onReady(fn) {
            fn();
        },
        me: fixture.me,
        isGM: fixture.me === "GM",
        now,
        dataFiles: [],
        get theme() {
            return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
        },
        localVariables: clone(state.scope),
        globalVariables: clone(state.db),
        async read(path, scope) {
            if (isLayout(path)) return JSON.parse(sessionStorage.getItem(path) ?? "null");
            return clone(get(path, scope));
        },
        async assign(path: string | Variables, value?: EIJson, scope: EIScope = "scope") {
            const batch = typeof path === "string" ? { [path]: value! } : path;
            const target = typeof path === "string" ? scope : ((value ?? "scope") as EIScope);
            const paths = Object.keys(batch);
            if (!paths.length || paths.length > 16)
                throw Object.assign(new Error("批量路径数量无效"), { code: "TOO_MANY_PATHS" });
            const next = clone(state[target]);
            const roles = clone(presets);
            for (const [key, item] of Object.entries(batch)) {
                if (paths.some((other) => key.startsWith(other + ".")))
                    throw Object.assign(new Error(key), { code: "INVALID_PATH", path: key });
                write(key.startsWith("角色.") ? roles : next, key, item);
            }
            if (typeof path === "string" && isLayout(path))
                sessionStorage.setItem(path, JSON.stringify(value));
            presets.角色 = roles.角色!;
            state[target] = next;
            for (const notify of listeners) notify();
        },
        subscribe(path, cb, scope) {
            let previous = JSON.stringify(get(path, scope));
            const notify = () => {
                const value = get(path, scope);
                const serialized = JSON.stringify(value);
                if (previous === serialized) return;
                previous = serialized;
                cb(clone(value));
            };
            listeners.add(notify);
            return () => {
                listeners.delete(notify);
            };
        },
        async parse(template) {
            const speakerField = /^\$\{角色\.\$\{当前\.发言者\}\.(显示名称|副标题)\}$/.exec(
                template,
            );
            if (speakerField) {
                const speaker = get("当前.发言者");
                return lookup(presets, ["角色", String(speaker), speakerField[1]]) ?? "??";
            }
            const resolve = (path: string) =>
                path.startsWith("全局.")
                    ? get(path.slice(3), "db")
                    : get(path.replace(/^变量\./, ""));
            const exact = template.match(/^\$\{([^{}]+)\}$/);
            return exact
                ? clone(resolve(exact[1]))
                : template.replace(/\$\{([^{}]+)\}/g, (_, path) => String(resolve(path) ?? ""));
        },
        msg(text) {
            console.info("[EI.msg]", text);
            if (import.meta.env.MODE === "dream") {
                const actor = /^%([^%]+)%/.exec(text)?.[1] ?? fixture.me;
                write(presets, "当前.发言者", actor);
                write(presets, "当前.消息", text.replace(/^%[^%]+%/, ""));
                for (const notify of listeners) notify();
            }
            const result = /^(?:%([^%]+)%)?\.(wind|dry)(?: (.+))?$/.exec(text);
            if (!result) return;
            const [, actor, command, arg] = result;
            const base = "角色." + (actor || fixture.me) + ".";
            const moods = decodeMoodTable(get(base + "心境表"));
            for (const m of moods) {
                if (command === "wind") {
                    if (m.alias === arg && canWind(m.state)) m.state = 0;
                } else if (m.region === "pool") {
                    const step = dryingSteps.find((s) => s.matches(m.state));
                    if (step && (!arg || arg === "all" || step.phase === arg))
                        m.state = step.target;
                }
                m.row.状态 = stateLabels[m.state];
            }
            for (const notify of listeners) notify();
        },
        toast(text) {
            console.info("[EI.toast]", text);
        },
        setDesignSize(w, h) {
            design = [w, h];
            window.dispatchEvent(new Event("resize"));
        },
        get viewport() {
            return viewport();
        },
        onResize(cb) {
            const update = () => cb(viewport());
            window.addEventListener("resize", update);
            update();
            return () => window.removeEventListener("resize", update);
        },
        get visible() {
            return !document.hidden;
        },
        onVisible(cb) {
            const update = () => cb(!document.hidden);
            document.addEventListener("visibilitychange", update);
            return () => document.removeEventListener("visibilitychange", update);
        },
    } satisfies Partial<EIApi>;
    Object.defineProperty(window, "EI", { configurable: true, value: mock });
}
