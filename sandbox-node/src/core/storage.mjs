// EI keys, validation and single-field reads shared by both layouts.
const progressDefaults = { 梦境深度: 4, 梦的指针: 0 };
const roomKeys = Object.keys(progressDefaults);
const scopeKey = '潮汐角色范围';
const grants = '潮汐全览角色';
const pending = '潮汐当前渗透';

function check(value, message) {
    if (!value) throw new Error(message);
}
function part(name) {
    check(
        typeof name === 'string' && name.trim() && !/[.\r\n]/u.test(name),
        '名称无法用于 EI 路径',
    );
    return name;
}
function token(name) {
    check(
        typeof name === 'string' && /^[\p{L}\p{M}\p{N}_]+$/u.test(name),
        '该别名无法安全用于平台指令',
    );
    return name;
}
function number(value, min = 0) {
    check(Number.isSafeInteger(value) && value >= min, '数值超出范围');
    return value;
}
function path(actor, key) {
    return '角色.' + part(actor) + '.' + part(key);
}
// A top-level sandbox key can be created on first write without a parent table.
function actorRecordKey(actor, kind) {
    return kind + '_' + part(actor);
}
const fragmentKey = '潮汐怪诞碎片';
const playerFragments = '潮汐玩家碎片';
const requestKey = '潮汐渗透提议';
function optionalValue(value) {
    return value === '未知变量' || value === '??' ? undefined : value;
}
const readList = (value) => {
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
    pending,
    fragmentKey,
    playerFragments,
    requestKey,
    check,
    part,
    token,
    number,
    path,
    actorRecordKey,
    optionalValue,
    readList,
};
export function createStorage(ei) {
    const read = async (key) => optionalValue(await ei.read(key, 'scope'));
    const write = (key, value) =>
        ei.assign(key, value && typeof value === 'object' ? JSON.stringify(value) : value, 'scope');
    async function readRecord(key) {
        const value = await read(key);
        return typeof value === 'string' && value ? JSON.parse(value) : value;
    }
    async function roleField(key) {
        const value = optionalValue(await ei.read(key));
        if (value != null || !ei.parse || /[{}$]/u.test(key)) return value;
        try {
            return optionalValue(await ei.parse('${' + key + '}'));
        } catch (e) {
            if (e.code === 'INVALID_PATH' || e.code === 'PARSE_ERROR') return undefined;
            throw e;
        }
    }
    async function moodRows(name) {
        const base = path(name, '心境表');
        const raw = await roleField(base);
        if (Array.isArray(raw)) return raw;
        if (
            typeof raw === 'string' &&
            raw.trim().startsWith('[') &&
            !raw.startsWith('[object Object]')
        )
            return readList(raw);
        const count = typeof raw === 'string' ? raw.split('[object Object]').length - 1 : 0;
        async function cellRow(i) {
            const prefix = base + '.' + i + '.';
            const region = await roleField(prefix + '区域');
            if (!region && !count) return null;
            check(['pool', 'growth'].includes(region), name + ' 心境表第 ' + i + ' 行区域无效');
            const [别名, 原句, 面向] = await Promise.all(
                ['别名', '原句', '面向'].map((k) => roleField(prefix + k)),
            );
            check(别名, name + ' 心境表第 ' + i + ' 行缺少别名');
            return { 区域: region, 别名, 原句, 面向 };
        }
        if (count) return Promise.all(Array.from({ length: count }, (_, i) => cellRow(i + 1)));
        const rows = [];
        for (let i = 1; i <= 18; i++) {
            const row = await cellRow(i);
            if (!row) break;
            rows.push(row);
        }
        if (!rows.length && raw) throw Error(name + ' 的心境表无法读取');
        return rows;
    }
    return { read, write, readRecord, roleField, moodRows };
}
