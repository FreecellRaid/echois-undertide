import messages from '../resources/messages.json' with { type: 'json' };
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
            check(await canSeeAll(), messages.progressDenied);
            return Object.fromEntries(
                await Promise.all(roomKeys.map(async (k) => [k, await read(k)])),
            );
        },
        setRoom(key: string, value: number) {
            return edit(() => {
                check(roomKeys.includes(key), messages.unknownProgress);
                number(value);
                return write(key, value);
            });
        },
        advancePointer(delta = 1) {
            return edit(async () => {
                check(Number.isSafeInteger(delta), messages.integerDelta);
                return write('dreamPointer', number(number(await read('dreamPointer')) + delta));
            });
        },
    };
}
