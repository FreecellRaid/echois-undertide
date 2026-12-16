import type { Fragment, FragmentRow, Edit } from '../types/models.ts';
import type { Storage } from '../platform/storage.ts';
import { check, path, readList } from '../platform/storage.ts';

export const fragmentKey = 'fragments';

export function checkedTable(rows: FragmentRow[]) {
    check(JSON.stringify(rows).length <= 2048, '怪诞碎片超出存储上限，请先整理记录或缩短描述');
    return rows;
}

export function createFragments(
    ei: EIApi,
    { roleField }: Storage,
    edit: Edit,
    announce: (name: string, text: string) => Promise<void>,
) {
    const deleted = new Map<string, { entry: FragmentRow; index: number }[]>();
    async function fragments(name: string): Promise<FragmentRow[]> {
        const key = path(name, fragmentKey);
        const raw = await roleField(key);
        // Some hosts stringify the table. In that case read its 1-based cells.
        const count =
            typeof raw === 'string' && raw.startsWith('[object Object]')
                ? raw.split('[object Object]').length - 1
                : 0;
        const rows = count
            ? await Promise.all(
                  Array.from({ length: count }, async (_, i) => ({
                      description: await roleField(key + '.' + (i + 1) + '.description'),
                  })),
              )
            : readList(raw);
        return rows.map((row) => {
            check(row && typeof row.description === 'string', '请检查怪诞碎片表的描述列');
            return { ...row };
        });
    }
    async function write(name: string, rows: FragmentRow[]) {
        check(ei.isGM || ei.me === name, '无权记录该角色的碎片');
        await ei.assign(path(name, fragmentKey), checkedTable(rows), 'scope');
    }
    function verify(rows: FragmentRow[], index: number, original?: string) {
        check(
            Number.isInteger(index) && rows[index]?.description === original && original != null,
            '碎片已变动，请重新选择',
        );
    }
    async function append(name: string, description: string) {
        const rows = await fragments(name);
        rows.push({ description });
        await write(name, rows);
        await announce(name, description);
        return rows.length - 1;
    }
    return {
        fragments,
        deleted,
        actions: {
            saveFragment(
                name: string,
                {
                    description,
                    index,
                    original,
                }: FragmentRow & { index?: number; original?: string },
            ) {
                const adding = index === undefined;
                return edit(
                    async () => {
                        check(
                            typeof description === 'string' && description.trim(),
                            '请填写碎片描述',
                        );
                        description = description.trim();
                        if (adding) return append(name, description);
                        const rows = await fragments(name);
                        verify(rows, index, original);
                        rows[index].description = description;
                        check(ei.isGM, '仅 DK 可修改碎片');
                        await write(name, rows);
                        return index;
                    },
                    adding && !!name && name === ei.me,
                );
            },
            removeFragment(name: string, { index, description }: Fragment) {
                return edit(async () => {
                    const rows = await fragments(name);
                    verify(rows, index, description);
                    const [entry] = rows.splice(index, 1);
                    check(ei.isGM, '仅 DK 可删除碎片');
                    await write(name, rows);
                    if (!deleted.has(name)) deleted.set(name, []);
                    deleted.get(name)!.push({ entry, index });
                });
            },
            canUndoDelete(name: string) {
                return ei.isGM && Boolean(deleted.get(name)?.length);
            },
            undoDelete(name: string) {
                return edit(async () => {
                    const history = deleted.get(name);
                    check(history?.length, '没有可恢复的碎片');
                    const { entry, index } = history.at(-1)!;
                    const rows = await fragments(name);
                    rows.splice(index, 0, entry);
                    check(ei.isGM, '仅 DK 可恢复碎片');
                    await write(name, rows);
                    history.pop();
                });
            },
        },
    };
}
