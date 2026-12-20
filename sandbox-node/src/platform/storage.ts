import { moodFields, decodeMoodTable, validMoodAlias } from '@undertide/core';
import fields from '../resources/fields.json' with { type: 'json' };
import messages from '../resources/messages.json' with { type: 'json' };

export type Storage = ReturnType<typeof createStorage>;
// EI keys, validation and single-field reads shared by both layouts.
const progressDefaults = { 梦境深度: 4, 梦的指针: 0 };
const roomKeys = Object.keys(progressDefaults);
const scopeKey = '角色可见范围';
export const moodRowLimit = 18;
export const fragmentKey = '怪诞碎片';

function check(value: unknown, message: string): asserts value {
    if (!value) throw new Error(message);
}
function part(name: string) {
    check(typeof name === 'string' && name.trim() && !/[.\r\n]/u.test(name), messages.unsafePath);
    return name;
}
function token(name: string) {
    check(typeof name === 'string' && validMoodAlias(name), messages.unsafeAlias);
    return name;
}
function number(value: number, min = 0) {
    check(Number.isSafeInteger(value) && value >= min, messages.outOfRange);
    return value;
}
function path(actor: string, key: string) {
    return fields.actorPrefix + part(actor) + '.' + part(key);
}
function optionalValue<T>(value: T) {
    return value === fields.missingValue || value === '??' ? undefined : value;
}
const readList = (value: unknown) => {
    value = optionalValue(value);
    if (value == null || value === '') return [];
    if (typeof value === 'string') value = JSON.parse(value);
    check(Array.isArray(value), messages.expectedList);
    return value;
};

export { roomKeys, scopeKey, check, part, token, number, path, readList };
export async function initializeSandbox(ei: EIApi) {
    // 旧名单不能直接当作默认公开范围。
    if (
        optionalValue(await ei.read(scopeKey, 'scope')) == null &&
        optionalValue(await ei.read('actorScope', 'scope')) != null
    )
        throw new Error('请 DK 先重建角色可见范围，再打开面板');
    if (ei.isGM) {
        const defaults = { ...progressDefaults, [scopeKey]: { 头像栏: null, 个人名单: {} } };
        const missing: Record<string, EIJson> = {};
        for (const [key, value] of Object.entries(defaults)) {
            // A declared variable may intentionally contain null or an empty string.
            if (Object.hasOwn(ei.localVariables ?? {}, key)) continue;
            if (optionalValue(await ei.read(key, 'scope')) == null) missing[key] = value;
        }
        if (ei.isGM && Object.keys(missing).length) await ei.assign(missing, 'scope');
    }
}
export function createStorage(ei: EIApi) {
    const read = async (key: string) => optionalValue(await ei.read(key, 'scope'));
    const write = (key: string, value: EIJson) => ei.assign(key, value, 'scope');
    const batch = (patch: Record<string, EIJson>) => ei.assign(patch, 'scope');
    async function roleField(key: string) {
        const value = optionalValue(await ei.read(key));
        if (value != null || !ei.parse || /[{}$]/u.test(key)) return value;
        try {
            return optionalValue(await ei.parse('${' + key + '}'));
        } catch (e) {
            if ((e as EIError).code === 'INVALID_PATH' || (e as EIError).code === 'PARSE_ERROR')
                return undefined;
            throw e;
        }
    }
    async function readTable(name: string) {
        const base = path(name, moodFields.moods);
        const raw = await roleField(base);
        if (
            Array.isArray(raw) ||
            (typeof raw === 'string' &&
                raw.trim().startsWith('[') &&
                !raw.startsWith('[object Object]'))
        )
            return readList(raw);
        const count = typeof raw === 'string' ? raw.split('[object Object]').length - 1 : 0;
        const rows = [];
        for (let i = 1; i <= (count || moodRowLimit); i++) {
            const prefix = base + '.' + i + '.';
            const 简称 = await roleField(prefix + '简称');
            if (!简称 && !count) break;
            const [心境, 区域, 面向, 状态] = await Promise.all(
                ['心境', '区域', '面向', '状态'].map((k) => roleField(prefix + k)),
            );
            rows.push({ 简称, 心境, 区域, 面向, 状态 });
        }
        return !rows.length && !raw ? null : rows;
    }

    function decodeSnapshot(table: unknown, exempt: unknown) {
        if (table === null) return { moods: [], stale: null };
        try {
            return { moods: decodeMoodTable(table, exempt), stale: null };
        } catch (error) {
            if (typeof exempt !== 'string' || !exempt) throw error;
            // 仅当移除整份名单就能通过校验时，才判定为豁免失效。
            return { moods: decodeMoodTable(table, ''), stale: exempt };
        }
    }

    let disposed = false;
    const repairs = new Map<string, Promise<ReturnType<typeof decodeMoodTable>>>();
    async function repair(name: string, stale: string) {
        // 指令对心境表和名单的写入可能先后到达，复查后只清理仍失效的原名单。
        await new Promise((resolve) => setTimeout(resolve, 250));
        const key = path(name, moodFields.exemptions);
        // 占位串模式要逐格读表，最后再取名单，避免写回读表前的旧值。
        const latest = decodeSnapshot(await readTable(name), await roleField(key));
        if (latest.stale === stale && !disposed && ei.me === 'GM') {
            try {
                await write(key, '');
            } catch {
                ei.toast?.(name + '的渗透豁免未能清空，请核对角色变量');
            }
        }
        return latest.moods;
    }
    async function moodRows(name: string) {
        const [table, exempt] = await Promise.all([
            readTable(name),
            roleField(path(name, moodFields.exemptions)),
        ]);
        const { moods, stale } = decodeSnapshot(table, exempt);
        if (!stale || disposed || ei.me !== 'GM') return moods;
        let pending = repairs.get(name);
        if (!pending) {
            pending = repair(name, stale).finally(() => repairs.delete(name));
            repairs.set(name, pending);
        }
        return pending;
    }
    return {
        read,
        write,
        batch,
        roleField,
        moodRows,
        dispose() {
            disposed = true;
        },
    };
}
