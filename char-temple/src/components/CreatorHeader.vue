<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { zones } from "../model";

const sections = {
    profile: "人物资料",
    story: "背景与锚点",
    ...zones,
    submission: "提交",
};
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
    let current = "profile";
    for (const id of Object.keys(sections)) {
        const section = document.querySelector(`.anchor-${id}`);
        if (section && section.getBoundingClientRect().top <= 72) current = id;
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
    <header>
        <div class="masthead">
            <small class="film">潮汐之下　／　试玩版</small>
            <h1>游离者角色卡</h1>
            <svg
                class="tide-mark"
                viewBox="0 0 200 130"
                fill="none"
                aria-hidden="true"
            >
                <g stroke="currentColor">
                    <ellipse
                        cx="100"
                        cy="67"
                        rx="92"
                        ry="54"
                        transform="rotate(-15 100 67)"
                        stroke-dasharray="1 4"
                    />
                    <ellipse
                        cx="100"
                        cy="67"
                        rx="80"
                        ry="43"
                        transform="rotate(-15 100 67)"
                    />
                    <path
                        fill="var(--gold)"
                        d="m103 12 5 31 20-17-9 24 30-9-20 17 34 3-31 9 26 13-33-1 16 23-26-16 4 27-16-23-10 26 1-30-26 17 14-23-33 5 25-17-32-6 31-6-21-16 31 6-10-26 21 19z"
                    />
                    <g transform="rotate(-15 102 67)">
                        <path
                            fill="var(--sheet)"
                            stroke-width="2"
                            d="M76 67q22-30 51 0-23 28-51 0Z"
                        />
                        <circle cx="102" cy="66" r="9" fill="currentColor" />
                        <circle
                            cx="105"
                            cy="63"
                            r="2"
                            fill="var(--sheet)"
                            stroke="none"
                        />
                    </g>
                </g>
            </svg>
        </div>
    </header>
    <nav ref="navigation" aria-label="表单导航">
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
header,
nav {
    padding-inline: var(--gutter);
}
header {
    background-color: var(--sheet);
    background-image: radial-gradient(
        color-mix(in srgb, var(--rule) 30%, transparent) 0.6px,
        transparent 0.85px
    );
    background-size: 4px 5px;
    padding-block: 18px;
}
.masthead {
    position: relative;
    padding: 22px 0;
    border-block: 1px solid var(--ink);
}
h1,
.film {
    font-family: var(--serif);
}
h1 {
    font-size: clamp(32px, 6vw, 62px);
    line-height: 1.25;
    letter-spacing: 0.09em;
    margin: 10px 0 0;
}
.film {
    display: inline-block;
    color: #faf6e9;
    background:
        repeating-linear-gradient(to right, #eee9d9 0 4px, transparent 4px 8px)
            3px 2px / calc(100% - 6px) 2px no-repeat,
        repeating-linear-gradient(to right, #eee9d9 0 4px, transparent 4px 8px)
            3px calc(100% - 2px) / calc(100% - 6px) 2px no-repeat,
        #26241f;
    padding: 5px 13px;
    letter-spacing: 0.13em;
    font-size: 12px;
}
.tide-mark {
    position: absolute;
    right: 1%;
    top: 50%;
    transform: translateY(-50%);
    width: clamp(88px, 22vw, 184px);
}
nav {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    gap: clamp(12px, 4vw, 44px);
    background: var(--sheet);
    border-block: 1px solid var(--ink);
}
nav button {
    padding: 12px 1px 9px;
    background: transparent;
    white-space: nowrap;
    color: var(--muted);
    border: 0;
    border-bottom: 3px solid transparent;
    border-radius: 0;
}
nav button:hover {
    border-color: transparent;
    box-shadow: none;
    color: var(--ink);
}
nav button[aria-current] {
    color: var(--ink);
    font-weight: 650;
    border-color: var(--ink);
}
@media (max-width: 480px) {
    nav {
        font-size: 14px;
        justify-content: space-between;
        gap: 4px;
    }
    header {
        padding-block: 10px;
    }
    .masthead {
        padding-block: 15px;
    }
}
</style>
