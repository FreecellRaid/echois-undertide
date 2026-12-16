import messages from '../resources/messages.json' with { type: 'json' };
import type { Fragment, FragmentRow, Edit } from '../types/models.ts';
import type { Storage } from '../platform/storage.ts';
import { fragmentKey, check, path, readList } from '../platform/storage.ts';

export function checkedTable(rows: FragmentRow[]) {
    check(JSON.stringify(rows).length <= 2048, messages.tableFull);
    return rows;
}

export function createFragments(
    ei: EIApi,
    { roleField, write: writeTable }: Storage,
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
            check(row && typeof row.description === 'string', messages.invalidFragments);
            return { ...row };
        });
    }
    async function write(name: string, rows: FragmentRow[]) {
        check(ei.isGM || ei.me === name, messages.fragmentDenied);
        await writeTable(path(name, fragmentKey), checkedTable(rows));
    }
    function verify(rows: FragmentRow[], index: number, original?: string) {
        check(
            Number.isInteger(index) && rows[index]?.description === original && original != null,
            messages.fragmentChanged,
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
                            messages.descriptionRequired,
                        );
                        description = description.trim();
                        if (adding) return append(name, description);
                        const rows = await fragments(name);
                        verify(rows, index, original);
                        rows[index].description = description;
                        check(ei.isGM, messages.editDenied);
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
                    check(ei.isGM, messages.deleteDenied);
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
                    check(history?.length, messages.nothingToUndo);
                    const { entry, index } = history.at(-1)!;
                    const rows = await fragments(name);
                    rows.splice(index, 0, entry);
                    check(ei.isGM, messages.restoreDenied);
                    await write(name, rows);
                    history.pop();
                });
            },
        },
    };
}
