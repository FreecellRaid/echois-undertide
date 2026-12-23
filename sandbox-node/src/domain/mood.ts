import { canRoll, canWind } from '@undertide/core';
import type { Card } from '../types/models.ts';

export function moodAction(card: Card | null, selected: string[]) {
    if (!card || selected.length > 3) return null;
    const states = selected.map((alias) => card.moods.find((m) => m.alias === alias)?.state);
    if (states.length === 1 && canWind(states[0])) return { wind: true };
    return states.every(canRoll) ? { wind: false } : null;
}
