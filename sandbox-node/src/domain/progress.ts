import { check, number, roomKeys, type Storage } from '../platform/storage.ts';
import type { Edit } from '../types/models.ts';
export function createProgress(
    { read, write }: Storage,
    edit: Edit,
    canSeeAll: () => Promise<boolean>,
) {
    return {
        async progress() {
            const [depth, pointer] = await Promise.all([read('dreamDepth'), read('dreamPointer')]);
            return { dreamDepth: depth, dreamPointer: pointer };
        },
        async room() {
            check(await canSeeAll(), '全桌进度仅对 DK 和获授权者可见');
            return Object.fromEntries(
                await Promise.all(roomKeys.map(async (k) => [k, await read(k)])),
            );
        },
        setRoom(key: string, value: number) {
            return edit(() => {
                check(roomKeys.includes(key), '未知房间字段');
                number(value);
                return write(key, value);
            });
        },
        advancePointer(delta = 1) {
            return edit(async () => {
                check(Number.isSafeInteger(delta), '指针调整须为整数');
                return write('dreamPointer', number(number(await read('dreamPointer')) + delta));
            });
        },
    };
}
