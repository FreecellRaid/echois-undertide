<script setup lang="ts">
defineProps<{ loading: boolean; error: string }>();

const titlePrefix = "潮汐之下";
const titleName = "游离者角色卡";

const rearFish = Array.from({ length: 8 }, (_, index) => {
    const position = index % 4;
    const school = Math.floor(index / 4);
    return {
        layer: "rear",
        xOffset: 0,
        top: 14 + (position % 2) * 9 + Math.random() * 7,
        size: 15 + Math.random() * 14,
        duration: 14 + Math.random() * 2,
        delay: -(4 + school * 7 + position * 0.55 + Math.random() * 0.45),
        swayPeriod: 1.4 + Math.random() * 1.1,
        swayDistance: 2,
    };
});
const frontFish = Array.from({ length: 3 }, (_, index) => ({
    layer: "front",
    xOffset: index < 2 ? -8 : 8,
    top: 5 + Math.random() * 24 + (index < 2 ? -5 : 7),
    size: 34 + Math.random() * 18,
    duration: 7 + Math.random() * 4,
    delay: -(1.2 + index * 3 + Math.random() * 2.2),
    swayPeriod: 0.9 + Math.random() * 1.7,
    swayDistance: 3 + Math.random() * 3,
}));
const fish = [...rearFish, ...frontFish];
</script>

<template>
    <header class="masthead" :class="{ loading }">
        <div class="water" aria-hidden="true">
            <div class="light-shafts">
                <span class="light-beam light-beam-left"></span>
                <span class="light-beam light-beam-center"></span>
                <span class="light-beam light-beam-right"></span>
            </div>
            <div class="header-waves"></div>
        </div>
        <span
            v-for="(member, index) in fish"
            :key="index"
            class="fish-track"
            :class="`fish-track-${member.layer}`"
            aria-hidden="true"
            :style="{
                '--fish-top': member.top + '%',
                '--fish-x-offset': member.xOffset + 'px',
                '--fish-size': member.size + 'px',
                '--sway-period': member.swayPeriod + 's',
                '--sway-distance': member.swayDistance + 'px',
                animationDuration: member.duration + 's',
                animationDelay: member.delay + 's',
            }"
        >
            <span class="fish"></span>
        </span>
        <p class="status" role="status" :class="{ error }" :aria-hidden="!loading">
            {{ error || "正在沉入梦境……" }}
        </p>
        <h1
            :aria-hidden="loading"
            :aria-label="titlePrefix + '·' + titleName"
        >
            <span class="title-prefix" aria-hidden="true">
                <span
                    v-for="(character, index) in titlePrefix"
                    :key="index"
                    class="title-character"
                    :style="{ '--phase': index }"
                    >{{ character }}</span
                >
            </span>
            <span
                class="title-dot title-character"
                :style="{ '--phase': titlePrefix.length }"
                aria-hidden="true"
                >·</span
            >
            <span class="title-name" aria-hidden="true">
                <span
                    v-for="(character, index) in titleName"
                    :key="index"
                    class="title-character"
                    :style="{ '--phase': titlePrefix.length + index + 1 }"
                    >{{ character }}</span
                >
            </span>
        </h1>
    </header>
</template>

<style scoped>
.masthead {
    position: relative;
    isolation: isolate;
    overflow: hidden;
    display: grid;
    align-items: center;
    min-height: clamp(116px, 18.75vw, 189px);
    padding: 20px var(--gutter);
    transition: transform 760ms cubic-bezier(0.65, 0, 0.18, 1);
}

.masthead.loading {
    transform: translateY(calc(50vh - 50%));
    transform: translateY(calc(50dvh - 50%));
}

/* 水面在画面中央时柔化上沿，移至页首后恢复光束。 */
.water {
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;
    mask-image: linear-gradient(transparent, #000 25%);
    mask-size: 100% 200%;
    mask-position: bottom;
    transition: mask-position 400ms ease 360ms;
    background:
        radial-gradient(
            ellipse at 70% -35%,
            color-mix(in srgb, var(--gold) 23%, transparent),
            transparent 70%
        ),
        linear-gradient(var(--sheet) 22%, var(--paper));
}

.loading .water {
    mask-position: top;
}

.status,
h1 {
    grid-area: 1 / 1;
    transition: opacity 320ms ease 300ms;
}

.status {
    z-index: 1;
    margin: 0;
    text-align: center;
    font: 600 clamp(19px, 3vw, 30px)/1.6 var(--serif);
    letter-spacing: 0.14em;
    opacity: 0;
    pointer-events: none;
    user-select: none;
    transition-delay: 0ms;
}
.status.error {
    color: var(--error);
    font-size: 16px;
    letter-spacing: normal;
    overflow-wrap: anywhere;
    pointer-events: auto;
}
.loading .status {
    opacity: 1;
}
.loading h1 {
    opacity: 0;
    user-select: none;
}

h1 {
    position: relative;
    z-index: 1;
    width: fit-content;
    margin: 0 auto;
    font: 700 clamp(34px, 6vw, 64px)/1.2 var(--serif);
    letter-spacing: 0.06em;
    text-align: center;
}

.title-character {
    display: inline-block;
    animation: character-wave 4.6s cubic-bezier(0.37, 0, 0.63, 1) infinite;
    animation-delay: calc(var(--phase) * -330ms);
}

.title-prefix {
    font-size: 0.5em;
    font-weight: 600;
    letter-spacing: 0.17em;
}

.title-dot {
    margin-inline: 0.45em;
    color: color-mix(in srgb, var(--gold) 60%, var(--ink));
    font-size: 0.55em;
}

.title-name {
    --wave-blur: 2px;
    white-space: nowrap;
    font-size: 0.8em;
}

.water::before {
    content: "";
    position: absolute;
    inset: 0;
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='grain'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.72' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Cpath d='M0 0h160v160H0z' filter='url(%23grain)'/%3E%3C/svg%3E");
    opacity: 0.2;
    mask-image: linear-gradient(
        to bottom,
        #000,
        rgb(0 0 0 / 0.5) 50%,
        transparent
    );
}

.light-shafts {
    --beam-gold: 38%;
    --beam-gold-soft: 30%;
    --beam-white: color-mix(in srgb, var(--sheet) 45%, white);
    --beam-fade-start: 16%;
    position: absolute;
    inset: -20% -12% -5%;
    opacity: 0.68;
}

.light-beam {
    position: absolute;
    inset: 0;
    mask-image: linear-gradient(
        #000 var(--beam-fade-start),
        transparent var(--beam-fade-end)
    );
}

.light-beam-left {
    --beam-fade-end: 88%;
    background: color-mix(in srgb, var(--gold) var(--beam-gold), transparent);
    clip-path: polygon(24% 0, 29% 0, 21% 100%, 8% 100%);
}

.light-beam-center {
    --beam-fade-end: 98%;
    background: color-mix(in srgb, var(--beam-white) 84%, transparent);
    clip-path: polygon(50% 0, 54% 0, 49% 100%, 35% 100%);
}

.light-beam-right {
    --beam-fade-end: 75%;
    background: color-mix(
        in srgb,
        var(--gold) var(--beam-gold-soft),
        transparent
    );
    clip-path: polygon(75% 0, 80% 0, 75% 100%, 62% 100%);
}

:global(html.dark .masthead .light-shafts) {
    --beam-gold: 18%;
    --beam-gold-soft: 15%;
    --beam-white: var(--sheet);
    --beam-fade-start: 0%;
}

.header-waves {
    --long-wave: clamp(190px, 34vw, 400px);
    --short-wave: clamp(132px, 23vw, 268px);
    position: absolute;
    inset: auto 0 8%;
    height: 60px;
    opacity: 0.36;
    background: color-mix(in srgb, var(--gold) 59%, var(--ink));
    mask:
        url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 320 60' preserveAspectRatio='none'%3E%3Cpath d='M0 30C53.33 12 106.67 12 160 30S266.67 48 320 30' fill='none' stroke='black' stroke-width='1.8'/%3E%3C/svg%3E")
            0 0 / var(--long-wave) 100% repeat-x,
        url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 224 60' preserveAspectRatio='none'%3E%3Cpath d='M0 34C37.33 44 74.67 44 112 34S186.67 24 224 34' fill='none' stroke='black' stroke-opacity='.64' stroke-width='1.4'/%3E%3C/svg%3E")
            0 0 / var(--short-wave) 100% repeat-x;
    animation: header-wave-drift 16s linear infinite;
}

.fish-track {
    position: absolute;
    inset: 0;
    pointer-events: none;
    animation: swim-across linear infinite;
}

.fish-track-front {
    z-index: 2;
}

.fish {
    position: absolute;
    left: calc(100% + 12px + var(--fish-x-offset));
    top: var(--fish-top);
    width: var(--fish-size);
    aspect-ratio: 2.25;
    opacity: 0.8;
    background: var(--gold);
    clip-path: polygon(
        0 51%,
        14% 27%,
        36% 11%,
        54% 15%,
        75% 39%,
        100% 8%,
        92% 50%,
        100% 93%,
        75% 64%,
        53% 88%,
        34% 89%,
        13% 73%
    );
    animation: fish-sway var(--sway-period) ease-in-out infinite alternate;
}
@keyframes character-wave {
    0%,
    100% {
        transform: translateY(2px);
        filter: blur(0);
    }
    50% {
        transform: translateY(-3px);
        filter: blur(var(--wave-blur, 0px));
    }
}

@keyframes header-wave-drift {
    to {
        mask-position:
            calc(-1 * var(--long-wave)) 0,
            calc(2 * var(--short-wave)) 0;
    }
}

@keyframes swim-across {
    from {
        transform: translate(0, 0);
    }
    to {
        transform: translate(calc(-100% - 80px), 59%);
    }
}

@keyframes fish-sway {
    from {
        transform: translateY(calc(-1 * var(--sway-distance))) rotate(-7deg)
            scaleX(0.94);
    }
    to {
        transform: translateY(var(--sway-distance)) rotate(-17deg) scaleX(1);
    }
}

@media (max-width: 480px) {
    .title-prefix {
        display: block;
        margin-bottom: 8px;
    }
    .title-dot {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
    }
    .fish {
        opacity: 0.4;
    }
}

@media (prefers-reduced-motion: reduce) {
    .masthead,
    .water,
    .status,
    h1 {
        transition: none;
    }
    .title-character,
    .header-waves,
    .fish {
        animation: none;
    }
    .fish-track {
        animation-play-state: paused;
    }
}
</style>
