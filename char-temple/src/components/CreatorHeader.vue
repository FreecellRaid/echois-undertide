<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { zones } from "../model";

const titlePrefix = "潮汐之下";
const titleName = "游离者角色卡";

const sections = {
    profile: "人物资料",
    story: "背景与锚点",
    ...zones,
    submission: "提交",
};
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
const isPinned = ref(false);
const activeSection = ref("profile");
const navigation = ref<HTMLElement>();

function scrollToSection(id: string) {
    const section = document.querySelector(`.anchor-${id}`);
    if (!section) return;
    const offset = (navigation.value?.offsetHeight ?? 0) + 8;
    window.scrollTo({
        top: window.scrollY + section.getBoundingClientRect().top - offset,
    });
    highlight();
}

function highlight() {
    const navBounds = navigation.value?.getBoundingClientRect();
    isPinned.value = Boolean(navBounds && navBounds.top <= 1);
    const threshold = (navBounds?.height ?? 0) + 12;
    let current = "profile";
    for (const id of Object.keys(sections)) {
        const section = document.querySelector(`.anchor-${id}`);
        if (section && section.getBoundingClientRect().top <= threshold)
            current = id;
    }
    const page = document.documentElement;
    const atBottom =
        page.scrollTop > 0 &&
        page.scrollHeight - page.scrollTop <= page.clientHeight + 2;
    activeSection.value = atBottom ? "submission" : current;
}

onMounted(() => {
    window.addEventListener("scroll", highlight, { passive: true });
    highlight();
});
onUnmounted(() => window.removeEventListener("scroll", highlight));
</script>

<template>
    <header class="masthead">
        <div class="water" aria-hidden="true">
            <div class="light-shafts"></div>
            <svg
                class="seabed-light"
                viewBox="0 0 760 180"
                preserveAspectRatio="none"
            >
                <g fill="none" stroke="currentColor" stroke-linecap="round">
                    <path
                        d="M-10 92C31 89 52 127 105 115S154 80 197 88s57 37 111 28 78-46 122-34 52 48 110 36 75-36 120-22 63 25 110 15M-10 152c52-21 80 6 125 3s52-29 101-22 56 31 108 20 76-30 125-15 59 26 103 11 82-8 118 4 59-7 100-19"
                    />
                    <path
                        d="M33 74c-6 19 24 27 29 42s-10 22-5 33 32 12 38 34m68-112c20 10 12 16 3 26s-15 23-2 32 19 8 22 14-3 21-17 39m91-118c-22 19-8 35 15 47s19 26 1 42-14 19-10 31m91-130c18 15 18 33 4 46s-12 25 1 31 25 18 18 50m101-118c-10 14-6 31 12 46s18 30-2 43-13 21-7 29m100-110c17 10 24 18 14 33s-6 27 14 34 18 29 10 43m76-105c-5 18-12 29 6 41s37 15 26 33-5 25 6 31"
                    />
                </g>
            </svg>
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
        <h1 :aria-label="titlePrefix + '·' + titleName">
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
    <nav ref="navigation" :class="{ pinned: isPinned }" aria-label="表单导航">
        <button
            v-for="(label, id) in sections"
            :key="id"
            type="button"
            :class="`nav-${id}`"
            :aria-current="activeSection === id ? 'location' : undefined"
            @click="scrollToSection(id)"
        >
            {{ label }}
        </button>
    </nav>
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
    background:
        radial-gradient(
            ellipse at 70% -35%,
            color-mix(in srgb, var(--gold) 23%, transparent),
            transparent 70%
        ),
        linear-gradient(var(--sheet) 22%, var(--paper));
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

.water {
    position: absolute;
    inset: 0;
    z-index: -1;
    pointer-events: none;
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
    position: absolute;
    inset: -20% -12% -5%;
    background:
        linear-gradient(
            114deg,
            transparent 18%,
            color-mix(in srgb, var(--gold) 18%, transparent) 24%,
            transparent 35%
        ),
        linear-gradient(
            109deg,
            transparent 48%,
            color-mix(in srgb, var(--sheet) 84%, transparent) 56%,
            transparent 65%
        ),
        linear-gradient(
            103deg,
            transparent 63%,
            color-mix(in srgb, var(--gold) 15%, transparent) 73%,
            transparent 85%
        );
    mask-image: linear-gradient(#000, transparent 95%);
    transform-origin: 60% 0;
    animation: light-drift 12s ease-in-out infinite alternate;
}

.seabed-light {
    position: absolute;
    inset: 20% -8% -8%;
    width: 116%;
    height: 88%;
    color: color-mix(in srgb, var(--gold) 59%, var(--ink));
    stroke-width: 1.6;
    mask-image: linear-gradient(transparent 10%, #000 54%, transparent 98%);
    opacity: 0.22;
    animation: caustic-drift 15s ease-in-out infinite alternate;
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

nav {
    position: sticky;
    top: 0;
    z-index: 2;
    isolation: isolate;
    display: flex;
    justify-content: center;
    gap: clamp(12px, 4vw, 44px);
    padding-inline: var(--gutter);
}

nav::before,
nav::after {
    content: "";
    position: absolute;
    inset: 0 0 -10px;
    pointer-events: none;
    z-index: -1;
}

nav::before {
    background: linear-gradient(
        to bottom,
        var(--paper) 8%,
        var(--paper) 54%,
        color-mix(in srgb, var(--paper) 82%, transparent) 75%,
        transparent 100%
    );
    clip-path: polygon(
        0 0,
        100% 0,
        100% 90%,
        95% 93%,
        88% 88%,
        80% 91%,
        72% 96%,
        63% 90%,
        54% 88%,
        45% 94%,
        36% 97%,
        28% 93%,
        19% 87%,
        10% 92%,
        0 94%
    );
    transition: opacity 0.35s ease;
}

nav::after {
    inset: 0 0 auto;
    height: 7px;
    background: color-mix(in srgb, var(--ink) 34%, var(--gold));
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 144 7'%3E%3Cpath d='M0 3.5C24 0 48 0 72 3.5S120 7 144 3.5' fill='none' stroke='black' stroke-width='1'/%3E%3C/svg%3E")
        0 0 / 144px 7px repeat-x;
    opacity: 0;
    transition: opacity 0.4s ease;
}

nav.pinned::before {
    opacity: 0.96;
}
nav.pinned::after {
    opacity: 0.48;
    animation: current-drift 8s linear infinite;
}

nav button {
    position: relative;
    padding: 16px 2px 12px;
    background: transparent;
    white-space: nowrap;
    color: var(--muted);
    border: 0;
    border-radius: 0;
    transition: color 0.2s ease;
}

nav button::before {
    content: "";
    position: absolute;
    top: 8px;
    left: 50%;
    width: 17px;
    height: 5px;
    border-radius: 50% 48% 50% 42%;
    background: var(--gold);
    opacity: 0;
    transform: translate(-50%, 3px) scaleX(0.25);
    transition:
        transform 0.3s ease,
        opacity 0.25s ease;
}

nav button:hover {
    box-shadow: none;
    color: var(--ink);
}
nav button[aria-current] {
    color: var(--ink);
    font-weight: 650;
}
nav button[aria-current]::before {
    opacity: 1;
    transform: translate(-50%, 0) scaleX(1);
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

@keyframes light-drift {
    from {
        transform: skewX(-6deg) translateX(-3%);
        opacity: 0.48;
    }
    to {
        transform: skewX(5deg) translateX(4%);
        opacity: 0.82;
    }
}

@keyframes caustic-drift {
    from {
        transform: translate(-2%, 2%) skewX(-7deg);
        opacity: 0.15;
    }
    to {
        transform: translate(2%, -2%) skewX(5deg);
        opacity: 0.35;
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

@keyframes current-drift {
    to {
        mask-position: 144px 0;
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
    nav {
        font-size: 14px;
        justify-content: space-between;
        gap: 4px;
    }
    .fish {
        opacity: 0.4;
    }
}

@media (prefers-reduced-motion: reduce) {
    .title-character,
    .light-shafts,
    .seabed-light,
    .fish,
    nav.pinned::after {
        animation: none;
    }
    .fish-track {
        animation-play-state: paused;
    }
    nav::before,
    nav::after,
    nav button,
    nav button::before {
        transition: none;
    }
}
</style>
