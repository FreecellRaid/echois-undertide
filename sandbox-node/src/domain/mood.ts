import type { Card } from '../types/models.ts';
export function moodAction(card: Card | null, selected: string[]) {
    const picks = selected.map((a) => card?.moods.find((m) => m!.alias === a));
    if (picks.some((m) => ![0, 1, 3].includes(m?.state ?? -1))) return null;
    const wind = [1, 3].includes(picks[0]?.state ?? -1);
    return {
        wind,
        aliases: wind
            ? selected.slice(0, 1)
            : picks.filter((m) => m?.state === 0).map((m) => m!.alias),
    };
}
