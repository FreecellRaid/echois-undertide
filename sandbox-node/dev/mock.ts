import { fixture } from './fixture';

type Variables = Record<string, EIJson>;
const clone = <T>(value: T) => structuredClone(value);

function segments(path: string) {
    const parts = path.split('.');
    if (parts.some((key) => !key || ['__proto__', 'constructor', 'prototype'].includes(key))) {
        throw Object.assign(new Error(path), { code: 'INVALID_PATH', path });
    }
    return parts;
}

function rowIndex(rows: EIJson[], key: string) {
    if (/^[1-9]\d*$/.test(key)) return Number(key) - 1;
    return rows.findIndex(
        (row) =>
            row &&
            typeof row === 'object' &&
            !Array.isArray(row) &&
            String(Object.values(row)[0]) === key,
    );
}

function lookup(root: EIJson, parts: string[]) {
    let value: EIJson | undefined = root;
    for (const key of parts) {
        if (!value || typeof value !== 'object') return undefined;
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
    const invalid = () => Object.assign(new Error(path), { code: 'INVALID_PATH', path });
    if (!parent || typeof parent !== 'object') throw invalid();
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
    const presets: Variables = {
        当前: { 观看者: fixture.me, 发言者: fixture.speaker },
        角色: { 玩家: now.players, ...clone(fixture.cards) },
    };
    const get = (path: string, scope: EIScope = 'scope') => {
        const parts = segments(path);
        return lookup(Object.hasOwn(presets, parts[0]) ? presets : state[scope], parts);
    };
    const listeners = new Set<() => void>();
    let design = (
        document.querySelector<HTMLMetaElement>('meta[name="ei-design-size"]')?.content ?? '800x450'
    )
        .split('x')
        .map(Number);
    const viewport = () => ({
        w: innerWidth,
        h: innerHeight,
        fit: Math.min(innerWidth / design[0], innerHeight / design[1]),
        scale: 1,
        dpr: devicePixelRatio,
    });
    const resize = () =>
        document.documentElement.style.setProperty('--ei-fit', String(viewport().fit));
    window.addEventListener('resize', resize);
    resize();

    const mock = {
        version: 2,
        libs: {},
        ready: Promise.resolve(),
        onReady(fn) {
            fn();
        },
        me: fixture.me,
        isGM: fixture.me === 'GM',
        now,
        dataFiles: [],
        get theme() {
            return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        },
        localVariables: clone(state.scope),
        globalVariables: clone(state.db),
        async read(path, scope) {
            return clone(get(path, scope));
        },
        async assign(path: string | Variables, value?: EIJson, scope: EIScope = 'scope') {
            const batch = typeof path === 'string' ? { [path]: value! } : path;
            const target = typeof path === 'string' ? scope : ((value ?? 'scope') as EIScope);
            const paths = Object.keys(batch);
            if (!paths.length || paths.length > 16)
                throw Object.assign(new Error('批量路径数量无效'), { code: 'TOO_MANY_PATHS' });
            const roleWrite = paths.every((k) => k.startsWith('角色.'));
            const next = clone(roleWrite ? presets : state[target]);
            for (const [key, item] of Object.entries(batch)) {
                if (paths.some((other) => key.startsWith(other + '.')))
                    throw Object.assign(new Error(key), { code: 'INVALID_PATH', path: key });
                write(next, key, item);
            }
            if (roleWrite) presets.角色 = next.角色!;
            else state[target] = next;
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
            const resolve = (path: string) =>
                path.startsWith('全局.')
                    ? get(path.slice(3), 'db')
                    : get(path.replace(/^变量\./, ''));
            const exact = template.match(/^\$\{([^{}]+)\}$/);
            return exact
                ? clone(resolve(exact[1]))
                : template.replace(/\$\{([^{}]+)\}/g, (_, path) => String(resolve(path) ?? ''));
        },
        async st(name, text) {
            for (const pair of text.split(',')) {
                const [alias, value] = pair.split('=');
                write(presets, '角色.' + name + '.' + alias, Number(value));
            }
            for (const notify of listeners) notify();
        },
        msg(text) {
            console.info('[EI.msg]', text);
            const wind = /^(?:%([^%]+)%)?\.wind (.+)$/.exec(text);
            if (wind) {
                const key = '角色.' + (wind[1] || fixture.me) + '.' + wind[2];
                if ([1, 3].includes(Number(get(key)))) write(presets, key, 0);
                for (const notify of listeners) notify();
                return;
            }
            const dry = /^(?:%([^%]+)%)?\.dry (wet|sunk)$/.exec(text);
            if (!dry) return;
            const name = dry[1] || fixture.me;
            const wet = dry[2] === 'wet';
            const rows = get('角色.' + name + '.心境表');
            if (!Array.isArray(rows)) return;
            for (const row of rows) {
                if (!row || typeof row !== 'object' || Array.isArray(row) || row.区域 !== 'pool')
                    continue;
                const key = '角色.' + name + '.' + row.别名;
                const state = Number(get(key));
                if (wet && (state === 1 || state === 3)) write(presets, key, 0);
                if (!wet && state === 2) write(presets, key, 3);
            }
            for (const notify of listeners) notify();
        },
        toast(text) {
            console.info('[EI.toast]', text);
        },
        setDesignSize(w, h) {
            design = [w, h];
            window.dispatchEvent(new Event('resize'));
        },
        get viewport() {
            return viewport();
        },
        onResize(cb) {
            const update = () => cb(viewport());
            window.addEventListener('resize', update);
            update();
            return () => window.removeEventListener('resize', update);
        },
        get visible() {
            return !document.hidden;
        },
        onVisible(cb) {
            const update = () => cb(!document.hidden);
            document.addEventListener('visibilitychange', update);
            return () => document.removeEventListener('visibilitychange', update);
        },
    } satisfies Partial<EIApi>;
    Object.defineProperty(window, 'EI', { configurable: true, value: mock });
}
