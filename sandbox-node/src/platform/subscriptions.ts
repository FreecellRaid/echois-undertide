import { moodFields } from '@undertide/core';
import fields from '../resources/fields.json' with { type: 'json' };

import { fragmentKey, moodRowLimit, roomKeys, scopeKey, path } from './storage.ts';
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
    let pending: ReturnType<typeof setTimeout> | undefined;
    // Observe one inspected card at a time to stay within EI's 32-path limit.
    function clearCard() {
        generation++;
        clearTimeout(pending);
        pending = undefined;
        for (const off of cardOffs) off();
        cardOffs = [];
    }
    async function watchCharacter(name = actor()) {
        clearCard();
        const generationAtStart = generation;
        if (!name || !(await visibleActors()).includes(name) || generation !== generationAtStart)
            return;
        // 多格和豁免可能分多条消息到达，合并这一批后只通知界面读一次快照。
        function scheduleRefresh() {
            if (generation !== generationAtStart || pending !== undefined) return;
            pending = setTimeout(() => {
                pending = undefined;
                changed();
            }, 16);
        }
        const bind = (key: string) => cardOffs.push(ei.subscribe(key, scheduleRefresh));
        const table = path(name, moodFields.moods);
        try {
            bind(table);
            bind(path(name, moodFields.exemptions));
            bind(path(name, fragmentKey));
            // 房间整表可能只返回对象占位串。同样行数下的状态变化要看单元格。
            for (let row = 1; row <= moodRowLimit; row++)
                bind(table + '.' + row + '.' + moodFields.status);
        } catch (error) {
            clearCard();
            throw error;
        }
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
