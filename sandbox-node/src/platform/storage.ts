import type { MoodRow } from '../types/models.ts';
export type Storage = ReturnType<typeof createStorage>;
// EI keys, validation and single-field reads shared by both layouts.
const progressDefaults = { dreamDepth: 4, dreamPointer: 0 };
const roomKeys = Object.keys(progressDefaults);
const scopeKey = 'actorScope';
const grants = 'overviewActors';

function check(value: unknown, message: string): asserts value {
    if (!value) throw new Error(message);
}
function part(name: string) {
    check(
        typeof name === 'string' && name.trim() && !/[.\r\n]/u.test(name),
        '名称无法用于 EI 路径',
    );
    return name;
}
function token(name: string) {
    check(
        typeof name === 'string' && /^[\p{L}\p{M}\p{N}_]+$/u.test(name),
        '该别名无法安全用于平台指令',
    );
    return name;
}
function number(value: number, min = 0) {
    check(Number.isSafeInteger(value) && value >= min, '数值超出范围');
    return value;
}
function path(actor: string, key: string) {
    return '角色.' + part(actor) + '.' + part(key);
}
function optionalValue<T>(value: T) {
    return value === '未知变量' || value === '??' ? undefined : value;
}
const readList = (value: unknown) => {
    value = optionalValue(value);
    if (value == null || value === '') return [];
    if (typeof value === 'string') value = JSON.parse(value);
    check(Array.isArray(value), '预期为列表，请检查房间数据');
    return value;
};

export {
    progressDefaults,
    roomKeys,
    scopeKey,
    grants,
    check,
    part,
    token,
    number,
    path,
    optionalValue,
    readList,
};
export function createStorage(ei: EIApi) {
    const read = async (key: string) => optionalValue(await ei.read(key, 'scope'));
    const write = (key: string, value: EIJson) =>
        ei.assign(key, value && typeof value === 'object' ? JSON.stringify(value) : value, 'scope');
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
            const region = row['区域'],
                alias = row['别名'];
            check(
                (region === 'pool' || region === 'growth') && alias,
                name + ' 心境表第 ' + (i + 1) + ' 行无效',
            );
            return { region, alias, text: row['原句'] ?? alias, aspect: row['面向'] ?? '' };
        }
        const base = path(name, '心境表');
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
            const region = await roleField(prefix + '区域');
            if (!region && !count) return null;
            check(['pool', 'growth'].includes(region), name + ' 心境表第 ' + i + ' 行区域无效');
            const [alias, text, aspect] = await Promise.all(
                ['别名', '原句', '面向'].map((k) => roleField(prefix + k)),
            );
            check(alias, name + ' 心境表第 ' + i + ' 行缺少别名');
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
        if (!rows.length && raw) throw Error(name + ' 的心境表无法读取');
        return rows;
    }
    return { read, write, roleField, moodRows };
}
