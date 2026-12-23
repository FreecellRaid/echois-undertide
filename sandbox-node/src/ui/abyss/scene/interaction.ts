import labels from '../../../resources/labels.json' with { type: 'json' };
import type { Mood } from '../../../types/models.ts';
const numerals = ['Ⅰ', 'Ⅱ', 'Ⅲ'];
export function moodLabel(alias: string, selected: string[]) {
    return numerals[selected.indexOf(alias)] ?? alias;
}
export function animateChoice(start: DOMRect) {
    const label = document.querySelector('.journal .pick:last-child strong');
    if (!label) return;
    const end = label.getBoundingClientRect();
    const float = label.cloneNode(true) as HTMLElement;
    Object.assign(float.style, {
        position: 'fixed',
        pointerEvents: 'none',
        top: end.y + 'px',
        left: end.x + 'px',
        fontSize: end.height * 0.76 + 'px',
    });
    document.body.append(float);
    const dx = start.x + start.width / 2 - end.x - end.width / 2,
        dy = start.y + start.height / 2 - end.y - end.height / 2;
    float
        .animate(
            [
                { transform: 'translate(' + dx + 'px,' + dy + 'px)', color: '#fff3cf' },
                { transform: 'none', opacity: 0 },
            ],
            { duration: 530, easing: 'ease-out' },
        )
        .finished.then(
            () => float.remove(),
            () => float.remove(),
        );
}
export function describe(m: Mood) {
    return (
        m.alias +
        ' · ' +
        m.aspect +
        labels.aspectSuffix +
        [labels.normal, labels.damp, labels.sunk, labels.exemptWet][m.state] +
        '　' +
        m.text
    );
}
