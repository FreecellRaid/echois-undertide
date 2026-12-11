<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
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

@keyframes current-drift {
    to {
        mask-position: 144px 0;
    }
}

@media (max-width: 480px) {
    nav {
        font-size: 14px;
        justify-content: space-between;
        gap: 4px;
    }
}

@media (prefers-reduced-motion: reduce) {
    nav.pinned::after {
        animation: none;
    }
    nav::before,
    nav::after,
    nav button,
    nav button::before {
        transition: none;
    }
}
</style>
