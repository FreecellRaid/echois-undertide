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
    async function moodRows(name: string) {
        const base = path(name, moodFields.moods);
        const [raw, exempt] = await Promise.all([
            roleField(base),
            roleField(path(name, moodFields.exemptions)),
        ]);
        if (
            Array.isArray(raw) ||
            (typeof raw === 'string' &&
                raw.trim().startsWith('[') &&
                !raw.startsWith('[object Object]'))
        )
            return decodeMoodTable(readList(raw), exempt);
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
        if (!rows.length && !raw) return [];
        return decodeMoodTable(rows, exempt);
    }
    return { read, write, batch, roleField, moodRows };
}
