import { randomFor } from '../scene/geometry.ts';
export function shape(n: string) {
    const r = randomFor(n);
    const four = () => Array.from({ length: 4 }, () => Math.round(36 + r() * 28) + '%').join(' ');
    return four() + ' / ' + four();
}
