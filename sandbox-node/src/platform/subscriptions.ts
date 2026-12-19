import { moodFields } from '@undertide/core';
import fields from '../resources/fields.json' with { type: 'json' };

import { fragmentKey, roomKeys, scopeKey, path } from './storage.ts';
export function subscribePanel(
    ei: EIApi,
    actor: () => string,
    visibleActors: () => Promise<string[]>,
    changed: () => void,
    reset: () => void,
) {
    const offs = [
        ei.subscribe(fields.players, changed),
        ...[...roomKeys, scopeKey].map((k) => ei.subscribe(k, changed, 'scope')),
    ];
    let cardOffs: (() => void)[] = [];
    let generation = 0;
    // Observe one inspected card at a time to stay within EI's 32-path limit.
    function clearCard() {
        generation++;
        for (const off of cardOffs) off();
        cardOffs = [];
    }
    async function watchCharacter(name = actor()) {
        clearCard();
        const generationAtStart = generation;
        if (!name || !(await visibleActors()).includes(name) || generation !== generationAtStart)
            return;
        const bind = (key: string, cb: () => void) =>
            cardOffs.push(ei.subscribe(path(name, key), cb));
        bind(moodFields.moods, changed);
        bind(moodFields.exemptions, changed);
        bind(fragmentKey, changed);
    }
    const follow = () => {
        void watchCharacter(actor()).catch(changed);
    };
    offs.push(
        ei.subscribe(fields.viewer, () => {
            reset();
            follow();
        }),
    );
    return {
        follow,
        watchCharacter,
        dispose() {
            clearCard();
            offs.forEach((off) => off());
        },
    };
}
