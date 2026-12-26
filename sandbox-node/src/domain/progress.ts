import messages from '../resources/messages.json' with { type: 'json' };
import { check, number, type Storage } from '../platform/storage.ts';
import type { Edit } from '../types/models.ts';
export function createProgress({ read, write }: Storage, edit: Edit, gm: () => void) {
    async function progress() {
        return { dreamPointer: await read('梦的指针') };
    }
    return {
        progress,
        async room() {
            gm();
            return progress();
        },
        setRoom(key: string, value: number) {
            return edit(() => {
                check(key === 'dreamPointer', messages.unknownProgress);
                number(value);
                return write('梦的指针', value);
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
