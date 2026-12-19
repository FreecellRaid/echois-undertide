import messages from '../resources/messages.json' with { type: 'json' };
import { check, number, roomKeys, type Storage } from '../platform/storage.ts';
import type { Edit } from '../types/models.ts';
export function createProgress({ read, write }: Storage, edit: Edit, gm: () => void) {
    const keys: Record<string, string> = { dreamDepth: '梦境深度', dreamPointer: '梦的指针' };
    return {
        async progress() {
            const [depth, pointer] = await Promise.all([read('梦境深度'), read('梦的指针')]);
            return { dreamDepth: depth, dreamPointer: pointer };
        },
        async room() {
            gm();
            return Object.fromEntries(
                await Promise.all(
                    Object.entries(keys).map(async ([key, k]) => [key, await read(k)]),
                ),
            );
        },
        setRoom(key: string, value: number) {
            return edit(() => {
                check(roomKeys.includes(keys[key]), messages.unknownProgress);
                number(value);
                return write(keys[key], value);
            });
        },
        advancePointer(delta = 1) {
            return edit(async () => {
                check(Number.isSafeInteger(delta), messages.integerDelta);
                return write('梦的指针', number(number(await read('梦的指针')) + delta));
            });
        },
    };
}
