<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from "vue";
import { zones } from "../model";

const sections = {
    profile: "人物资料",
    story: "背景与锚点",
    ...zones,
    submission: "提交",
};
const isPinned = ref(false);
const activeSection = ref("profile");
const navigation = ref<HTMLElement>();

const marker = ref<HTMLElement>();
let movement: Animation | undefined;

function positionMarker(animate = false) {
    const nav = navigation.value;
    const bar = marker.value;
    const button = nav?.querySelector("[aria-current]");
    if (!nav || !bar || !button) return;

    const origin = nav.getBoundingClientRect().left;
    const target = button.getBoundingClientRect();
    const center = target.left + target.width / 2 - origin;
    const current = bar.getBoundingClientRect();
    const start = current.left + current.width / 2 - origin;
    movement?.cancel();
    bar.style.left = `${center}px`;
    if (!animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // 从当前画面接续，前端先行，尾端追上后略微压缩再复原。
    const width = bar.offsetWidth;
    const stretch = Math.min(Math.abs(center - start) * 0.45, 56);
    movement = bar.animate(
        [
            {
                left: `${start}px`,
                width: `${current.width}px`,
                easing: "cubic-bezier(0.3, 0, 0.25, 1)",
            },
            {
                offset: 0.36,
                width: `${width + stretch}px`,
                easing: "cubic-bezier(0.2, 0.65, 0.35, 1)",
            },
            {
                offset: 0.76,
                left: `${center}px`,
                width: `${width - 3}px`,
                easing: "ease-out",
            },
            { left: `${center}px`, width: `${width}px` },
        ],
        420,
    );
}

watch(activeSection, () => positionMarker(true), { flush: "post" });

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
        if (section && section.getBoundingClientRect().top <= threshold) current = id;
    }
    const page = document.documentElement;
    const atBottom =
        page.scrollTop > 0 && page.scrollHeight - page.scrollTop <= page.clientHeight + 2;
    activeSection.value = atBottom ? "submission" : current;
}

const resizeObserver = new ResizeObserver(() => {
    highlight();
    positionMarker();
});

onMounted(() => {
    window.addEventListener("scroll", highlight, { passive: true });
    highlight();
    positionMarker();
    if (navigation.value) resizeObserver.observe(navigation.value);
});
onUnmounted(() => {
    resizeObserver.disconnect();
    window.removeEventListener("scroll", highlight);
});
</script>

<template>
    <nav ref="navigation" :class="{ pinned: isPinned }" aria-label="表单导航">
        <span ref="marker" class="marker" aria-hidden="true" />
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

nav::before {
    content: "";
    position: absolute;
    inset: 0 0 -10px;
    pointer-events: none;
    z-index: -1;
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

nav.pinned::before {
    opacity: 0.96;
}
nav button {
    padding: 16px 2px 12px;
    background: transparent;
    white-space: nowrap;
    color: var(--muted);
    border: 0;
    border-radius: 0;
    transition: color 0.2s ease;
}

.marker {
    position: absolute;
    pointer-events: none;
    top: 8px;
    width: 17px;
    height: 5px;
    border-radius: 50% 48% 50% 42%;
    background: var(--gold);
    transform: translateX(-50%);
}

nav button:hover {
    box-shadow: none;
    color: var(--ink);
}
nav button[aria-current] {
    color: var(--ink);
    font-weight: 650;
}

@media (max-width: 480px) {
    nav {
        font-size: 14px;
        justify-content: space-between;
        gap: 4px;
    }
}

@media (prefers-reduced-motion: reduce) {
    nav::before,
    nav button {
        transition: none;
    }
}
</style>
