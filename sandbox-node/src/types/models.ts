import type { MoodState, Zone } from '@undertide/core';
export type { MoodState };
export type MoodRow = { alias: string; text: string; aspect: string; region: Zone };
export type Mood = MoodRow & { state: MoodState };
export type FragmentRow = { description: string };
export type Fragment = FragmentRow & { index: number };
export type Card = {
    name: string;
    moods: Mood[];
    fragments: Fragment[];
    wet: string[];
    infiltrationDue: boolean;
};
export type ReadCard = (name: string) => Promise<Card>;
export type Edit = <T>(action: () => Promise<T>, allowSelf?: boolean) => Promise<T>;
export type Scope = { room: string[] | null; viewers: Record<string, string[]> };
export type Portrait = {
    actor: string;
    image: string;
    scale: number;
    offsetX: number;
    offsetY: number;
};
export type SettingsPatch = { config?: Scope; image?: string; rows?: Portrait[] };
