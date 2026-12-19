import { canRoll, canWind } from '@undertide/core';
import type { Card } from '../types/models.ts';
export function moodAction(card: Card | null, selected: string[]) {
    const picks = selected.map((a) => card?.moods.find((m) => m.alias === a));
    if (picks.some((m) => !canRoll(m?.state) && !canWind(m?.state))) return null;
    const wind = canWind(picks[0]?.state);
    return {
        wind,
        aliases: wind
            ? selected.slice(0, 1)
            : selected.filter((_, index) => canRoll(picks[index]?.state)),
    };
}
