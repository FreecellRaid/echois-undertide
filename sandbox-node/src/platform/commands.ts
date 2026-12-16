import messages from '../resources/messages.json' with { type: 'json' };
import type { ReadCard, MoodState } from '../types/models.ts';
import type { Storage } from './storage.ts';
import { check, token, path } from './storage.ts';

export function createCommands(
    ei: EIApi,
    actor: () => string,
    character: ReadCard,
    roleField: Storage['roleField'],
) {
    // EI.st and EI.msg share the same throttle. A failed notice must not retry the write.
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
        check(name, messages.targetRequired);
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
            // Never enter the wet phase again after raising a sunk mood.
            for (const [sources, target, phase] of [
                [[1, 3], 0, 'wet'],
                [[2], 3, 'sunk'],
            ] as [number[], number, string][]) {
                let remaining = pool.filter((m) => sources.includes(m.state));
                async function pending() {
                    ensureTarget();
                    const states = await Promise.all(
                        remaining.map((m) => roleField(path(name, m.alias))),
                    );
                    ensureTarget();
                    return remaining.filter(({ state }, i) => {
                        const value = states[i];
                        if (value === state || value === String(state)) return true;
                        check(
                            value === target || value === String(target),
                            target === 3 && (value === 1 || value === '1')
                                ? messages.outdatedCommand
                                : messages.dryingConflict,
                        );
                        return false;
                    });
                }
                while (remaining.length) {
                    const delay = nextNotice - Date.now();
                    if (delay > 0) await wait(delay);
                    remaining = await pending();
                    if (!remaining.length) break;
                    ensureTarget();
                    send('.dry ' + phase);
                    // EI.msg has no receipt. Never repeat a command without observed progress.
                    const deadline = Date.now() + 8000;
                    const before = remaining.length;
                    while (remaining.length === before) {
                        check(Date.now() < deadline, messages.dryingTimeout);
                        await wait(350);
                        remaining = await pending();
                    }
                }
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
    async function setMoods(name: string, aliases: string[], state: MoodState, requireWet = false) {
        check(ei.isGM || name === ei.me, messages.ownActorOnly);
        check([0, 1, 2, 3].includes(state), messages.unknownState);
        const card = await character(name);
        check(
            aliases.length && aliases.every((a) => card.moods.some((m) => m.alias === a)),
            messages.moodMissing,
        );
        if (requireWet)
            check(
                aliases.every((a) => card.wet.includes(a)),
                messages.wetChanged,
            );
        if (state === 3)
            check(
                aliases.every((a) => card.moods.some((m) => m.alias === a && m.region === 'pool')),
                messages.poolOnly,
            );
        const expression = aliases.map((a) => token(a) + '=' + state).join(',');
        check(expression.length <= 200, messages.expressionTooLong);
        check(ei.isGM || name === ei.me, messages.identityChanged);
        await ei.st(name, expression);
        nextNotice = Date.now() + 1100;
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
