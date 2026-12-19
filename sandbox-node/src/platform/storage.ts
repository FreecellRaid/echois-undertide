import { moodFields } from '@undertide/core';
import fields from '../resources/fields.json' with { type: 'json' };
import messages from '../resources/messages.json' with { type: 'json' };
import type { MoodRow } from '../types/models.ts';
export type Storage = ReturnType<typeof createStorage>;
// EI keys, validation and single-field reads shared by both layouts.
const progressDefaults = { dreamDepth: 4, dreamPointer: 0 };
const roomKeys = Object.keys(progressDefaults);
const scopeKey = 'actorScope';
export const fragmentKey = 'fragments';

function check(value: unknown, message: string): asserts value {
    if (!value) throw new Error(message);
}
function part(name: string) {
    check(typeof name === 'string' && name.trim() && !/[.\r\n]/u.test(name), messages.unsafePath);
    return name;
}
function token(name: string) {
    check(typeof name === 'string' && /^[\p{L}\p{M}\p{N}_]+$/u.test(name), messages.unsafeAlias);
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
    if (ei.isGM) {
        const defaults = { ...progressDefaults, [scopeKey]: { room: null, viewers: {} } };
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
    async function moodRows(name: string): Promise<MoodRow[]> {
        function decode(row: Record<string, string>, i: number): MoodRow {
            const region = row[moodFields.region],
                alias = row[moodFields.alias];
            check(
                (region === 'pool' || region === 'growth') && alias,
                name + messages.rowNumber + (i + 1) + messages.invalidRow,
            );
            return {
                region,
                alias,
                text: row[moodFields.text] ?? alias,
                aspect: row[moodFields.aspect] ?? '',
            };
        }
        const base = path(name, moodFields.moods);
        const raw = await roleField(base);
        if (Array.isArray(raw)) return raw.map(decode);
        if (
            typeof raw === 'string' &&
            raw.trim().startsWith('[') &&
            !raw.startsWith('[object Object]')
        )
            return readList(raw).map(decode);
        const count = typeof raw === 'string' ? raw.split('[object Object]').length - 1 : 0;
        async function cellRow(i: number): Promise<MoodRow | null> {
            const prefix = base + '.' + i + '.';
            const region = await roleField(prefix + moodFields.region);
            if (!region && !count) return null;
            check(
                ['pool', 'growth'].includes(region),
                name + messages.rowNumber + i + messages.invalidRegion,
            );
            const [alias, text, aspect] = await Promise.all(
                [moodFields.alias, moodFields.text, moodFields.aspect].map((k) =>
                    roleField(prefix + k),
                ),
            );
            check(alias, name + messages.rowNumber + i + messages.missingAlias);
            return { region, alias, text: text ?? alias, aspect: aspect ?? '' };
        }
        if (count)
            return (
                await Promise.all(Array.from({ length: count }, (_, i) => cellRow(i + 1)))
            ).filter((row) => row !== null);
        const rows = [];
        for (let i = 1; i <= 18; i++) {
            const row = await cellRow(i);
            if (!row) break;
            rows.push(row);
        }
        if (!rows.length && raw) throw Error(name + messages.unreadableMoods);
        return rows;
    }
    return { read, write, batch, roleField, moodRows };
}
