export function randomFor(text) {
    let seed = 2166136261;
    for (const char of text) seed = Math.imul(seed ^ char.codePointAt(0), 16777619);
    return () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}

export function fishShape(text) {
    const r = randomFor(text);
    const h = 20 + r() * 16,
        nose = 134 + r() * 9,
        tail = 12 + r() * 24;
    const fin = 45 + r() * 35;
    const length = 15 + r() * 25;
    const tip = fin - 22 + r() * 36;
    return {
        body: `M34 40 Q71 ${40 - h * 1.65} 114 ${40 - h * 0.48} Q${nose} 34 ${nose} 40 Q113 ${40 + h} 81 ${40 + h * 0.77} Q60 ${40 + h * 0.65} 34 46 Z
        M${fin} 27 Q${tip} ${-8 + r() * 21} ${fin + length} 20 L${fin + 23} 27 Z
        M70 54 L92 54 Q85 69 ${43 + r() * 28} ${62 + r() * 16} Z`,
        tail: `M38 39 Q18 34 3 ${42 - tail} L${10 + r() * 13} 42 L3 ${42 + tail} Q19 51 38 46Z`,
        speed: 2 + r() * 2,
        size: 0.76 + r() * 0.12,
    };
}

export function crack(text, index) {
    const r = randomFor(text);
    const x = 18 + 30 * r(),
        y = 12 + r() * 24;
    return {
        d: `M-5 72 L${x} ${y} L65 2 L${x + 10 + r() * 9} ${y + 19} Z M${x + 6} ${y + 22} L75 29 L58 47 Z M6 32 L14 22 L13 37Z`,
        angle: r() * 100 - 50,
        left: 14 + ((index * 23 + r() * 5) % 66),
        top: 69 + r() * 3,
    };
}

// Sample by distance so the shoal keeps its spacing near the turns.
const track = [{ x: 560, y: 454, d: 0 }];
for (let i = 1; i <= 480; i++) {
    const t = (i * Math.PI) / 240;
    const x = 560 + 438 * Math.sin(t),
        y = 454 + (135 + 140 * Math.cos(t) ** 16) * Math.sin(2 * t);
    const last = track[i - 1];
    track.push({ x, y, d: last.d + Math.hypot(x - last.x, y - last.y) });
}
export function position(phase, count = 1) {
    // Stagger the two passes through the centre for even-sized shoals.
    if (count % 2 === 0) phase += (Math.cos(phase * 2 * Math.PI) * 0.25) / Math.max(6, count);
    phase = (phase + 1) % 1;
    const distance = (phase % 1) * track.at(-1).d;
    const i = track.findIndex((p) => p.d >= distance);
    const a = track[Math.max(0, i - 1)],
        b = track[Math.max(1, i)];
    const f = (distance - a.d) / (b.d - a.d);
    // Switch layers at the two outer turns, away from the portrait.
    const front = b.x > a.x;
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, direction: front ? 1 : -1, front };
}

// Fill the widest row first and centre incomplete rows.
export function bubblePoint(i, total) {
    if (i < 0 || i >= total) throw new RangeError('成长圈下标越界');
    const width = Math.ceil((Math.sqrt(8 * total + 1) - 1) / 2);
    let row = 0;
    while (i >= width - row) {
        i -= width - row;
        total -= width - row;
        row++;
    }
    return {
        left: 560 + (i - (Math.min(total, width - row) - 1) / 2) * 179 + 'px',
        top: 90 + (row * 145) / Math.max(width - 1, 1) + 'px',
    };
}

// A periodic radial displacement gives a seamless loop that can rotate as a whole.
export function waveRing(amplitude, frequency) {
    const points = Array.from({ length: 160 }, (_, i) => {
        const angle = (2 * Math.PI * i) / 160;
        const radius = 37 + amplitude * Math.sin(frequency * angle);
        return (
            (50 + radius * Math.cos(angle)).toFixed(2) +
            ',' +
            (50 + radius * Math.sin(angle)).toFixed(2)
        );
    });
    return 'M' + points.join(' L') + 'Z';
}

// Two parallel runs joined by semicircles keep opposite swimmers apart.
export function bottomPoint(phase, time, seed) {
    const radius = 40,
        run = 808,
        half = run + Math.PI * radius;
    const distance = (phase % 1) * half * 2;
    const sign = distance < half ? 1 : -1;
    const along = distance % half;
    const turn = Math.max(0, along - run) / radius;
    const offset = Math.min(run, along) - run / 2 + radius * Math.sin(turn);
    const drift = 6 * Math.sin(time * 0.84 + seed * 19) + 3 * Math.sin(time * 0.43 * seed + seed);
    return {
        x: 560 + sign * offset,
        y: 799 - sign * radius * Math.cos(turn) + drift,
        direction: sign * (turn < Math.PI / 2 ? 1 : -1),
    };
}

export function bubbleStyle(text) {
    const r = randomFor('bubble:' + text);
    const px = (range) => ((r() - 0.5) * 2 * range).toFixed(1) + 'px';
    return {
        '--diameter': (84 + r() * 36).toFixed(1) + 'px',
        '--lag': -r() * 18 + 's',
        '--period': 12 + r() * 9 + 's',
        '--x1': px(17),
        '--x2': px(17),
        '--x3': px(17),
        '--y1': px(12),
        '--y2': px(12),
        '--y3': px(12),
    };
}
