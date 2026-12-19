import { moodPatch, dryingSteps, type DecodedMood } from '@undertide/core';
import messages from '../resources/messages.json' with { type: 'json' };
import type { ReadCard, MoodState } from '../types/models.ts';
import type { Storage } from './storage.ts';
import { check, token, path } from './storage.ts';

export function createCommands(
    ei: EIApi,
    actor: () => string,
    character: ReadCard,
    storage: Storage,
) {
    // Chat messages share a throttle. A failed notice must not retry the write.
    let nextNotice = 0;
    async function announceFragment(name: string, description: string) {
        const gmSender = ei.isGM;
        const delay = nextNotice - Date.now();
        if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
        try {
            check(
                gmSender === ei.isGM && (gmSender ? !/[%\r\n]/u.test(name) : name === ei.me),
                messages.speakerChanged,
            );
            const text = description.trim().replace(/[\r\n]+/gu, ' ');
            ei.msg(
                (gmSender ? '%' + name + '%' : '') +
                    '【' +
                    name +
                    messages.receivedFragment +
                    text +
                    '】',
            );
            nextNotice = Date.now() + 1100;
        } catch {
            ei.toast?.(messages.announcementFailed);
        }
    }
    function send(command: string) {
        const name = actor();
        check(name, messages.chooseActor);
        check(!ei.isGM || !/[%\r\n]/u.test(name), messages.unsafeActor);
        ei.msg((ei.isGM ? '%' + name + '%' : '') + command);
        nextNotice = Date.now() + 1100;
    }
    let drying = false;
    let disposed = false;
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
    async function autoDry(name: string) {
        check(!drying, messages.drying);
        const viewer = ei.me;
        const gm = ei.isGM;
        function ensureTarget() {
            check(
                !disposed && name && viewer === ei.me && gm === ei.isGM && actor() === name,
                messages.dryingCancelled,
            );
        }
        drying = true;
        try {
            ensureTarget();
            const { moods } = await character(name);
            const pool = moods.filter((m) => m.region === 'pool');
            const expected = pool.flatMap((m) => {
                const step = dryingSteps.find((s) => s.matches(m.state));
                return step ? [{ alias: m.alias, target: step.target }] : [];
            });
            if (!expected.length) return;
            const delay = nextNotice - Date.now();
            if (delay > 0) await wait(delay);
            ensureTarget();
            send('.dry');
            const deadline = Date.now() + 8000;
            while (true) {
                ensureTarget();
                const fresh = await storage.moodRows(name);
                ensureTarget();
                if (
                    expected.every((e) =>
                        fresh.some((m) => m.alias === e.alias && m.state === e.target),
                    )
                )
                    return;
                check(Date.now() < deadline, messages.dryingTimeout);
                await wait(350);
            }
        } finally {
            drying = false;
        }
    }
    function sendRoll(aliases: string[], modifier: number, extraWet?: string) {
        check(Number.isSafeInteger(modifier), messages.integerModifier);
        const args = [...aliases];
        if (modifier) args.push('m' + modifier);
        if (extraWet) args.push('w' + token(extraWet));
        send(['.tide', ...args].join(' '));
    }
    async function setMoods(name: string, aliases: string[], state: MoodState) {
        const viewer = ei.me;
        check(ei.isGM || name === viewer, messages.ownActorOnly);
        check([0, 1, 2, 3].includes(state), messages.unknownState);
        const { moods } = await character(name);
        const updates = new Map<DecodedMood, MoodState>();
        check(aliases.length, messages.moodMissing);
        for (const alias of aliases) {
            const m = moods.find((row) => row.alias === alias);
            check(m, messages.moodMissing);
            check(state < 2 || m.region === 'pool', messages.poolOnly);
            updates.set(m, state);
        }
        check(viewer === ei.me, messages.viewerChanged);
        const patch = Object.entries(moodPatch(moods, updates)).map(([key, value]) => [
            path(name, key),
            value,
        ]);
        await storage.batch(Object.fromEntries(patch));
    }
    return {
        send,
        sendRoll,
        setMoods,
        announceFragment,
        autoDry,
        dispose: () => {
            disposed = true;
        },
    };
}
