import fields from '../resources/fields.json' with { type: 'json' };
import messages from '../resources/messages.json' with { type: 'json' };
import { check, scopeKey } from './storage.ts';
import type { SettingsPatch, Portrait } from '../types/models.ts';
const table = '角色立绘',
    fallback = '默认立绘';

const portraitColumns = ['actor', 'image', 'scale', 'offsetX', 'offsetY'] as const;
const columns = {
    actor: '角色',
    image: '图片',
    scale: '缩放',
    offsetX: '水平偏移',
    offsetY: '垂直偏移',
};
function encode(rows: Portrait[]) {
    return rows.map((row) => Object.fromEntries(portraitColumns.map((k) => [columns[k], row[k]])));
}
function decode(rows: Record<string, EIJson>[]) {
    return rows.map(
        (row) => Object.fromEntries(portraitColumns.map((k) => [k, row[columns[k]]])) as Portrait,
    );
}
const empty = (value: unknown) => value == null || value === fields.missingValue || value === '??';
export function portraitRow(name: string): Portrait {
    return { actor: name, image: '', scale: 1, offsetX: 0, offsetY: 0 };
}
async function readRows(ei: EIApi): Promise<Portrait[]> {
    const raw = await ei.read(table);
    if (empty(raw) || raw === '') return [];
    if (Array.isArray(raw)) return decode(raw);
    if (typeof raw === 'string' && raw.startsWith('[object Object]')) {
        return Promise.all(
            raw
                .split('[object Object]')
                .slice(1)
                .map(async (_, i) => {
                    const row = portraitRow('');
                    for (const key of portraitColumns) {
                        const value = await ei.read(table + '.' + (i + 1) + '.' + columns[key]);
                        if (!empty(value)) Object.assign(row, { [key]: value });
                    }
                    return row;
                }),
        );
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw Error(messages.invalidPortraits);
    return decode(parsed);
}
export async function initializePortraits(ei: EIApi) {
    if (!ei.isGM || ei.me !== 'GM') return;
    const missing: Record<string, EIJson> = {};
    if (empty(await ei.read(fallback))) missing[fallback] = '';
    if (empty(await ei.read(table)))
        missing[table] = encode([...ei.now.players, ...(ei.now.npcs ?? [])].map(portraitRow));
    if (Object.keys(missing).length) await ei.assign(missing);
}
export async function writeSettings(ei: EIApi, changes: SettingsPatch) {
    const patch: Record<string, EIJson> = {};
    if (changes.config)
        patch[scopeKey] = { 头像栏: changes.config.room, 个人名单: changes.config.viewers };
    if (changes.image !== undefined) patch[fallback] = changes.image;
    if (changes.rows?.length) {
        const rows = await readRows(ei);
        for (const row of changes.rows) {
            const index = rows.findIndex((r) => r.actor === row.actor);
            if (index < 0) rows.push(row);
            else rows[index] = row;
        }
        patch[table] = encode(rows);
    }
    check(ei.isGM, messages.gmRequired);
    if (Object.keys(patch).length) await ei.assign(patch, 'scope');
}

export async function readPortraits(ei: EIApi) {
    const [list, image] = await Promise.all([readRows(ei), ei.read(fallback)]);
    return { list, image: empty(image) ? '' : String(image) };
}
export function observePortraits(ei: EIApi, refresh: () => void) {
    return [ei.subscribe(table, refresh), ei.subscribe(fallback, refresh)];
}
export function observeGender(
    ei: EIApi,
    actor: string,
    update: (value: string) => void,
    fail: (error: Error) => void,
) {
    const key = fields.actorPrefix + actor + fields.genderSuffix;
    let active = true;
    const off = ei.subscribe(key, update);
    void ei.read(key).then(
        (value) => {
            if (active) update(value);
        },
        (error) => {
            if (active) fail(error);
        },
    );
    return () => {
        active = false;
        off();
    };
}
