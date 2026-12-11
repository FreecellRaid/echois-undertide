import { createApp } from "vue";
import Creator from "./Creator.vue";

createApp(Creator).mount("#app");

const page = document.documentElement;
let scrollbarTimer: ReturnType<typeof setTimeout>;

window.addEventListener(
    "scroll",
    () => {
        page.classList.add("page-scrolling");
        clearTimeout(scrollbarTimer);
        scrollbarTimer = setTimeout(
            () => page.classList.remove("page-scrolling"),
            750,
        );
    },
    { passive: true },
);

page.addEventListener(
    "pointermove",
    (event) => {
        page.classList.toggle(
            "page-scrollbar-hover",
            event.pointerType === "mouse" &&
                event.clientX >= page.clientWidth - 8,
        );
    },
    { passive: true },
);
page.addEventListener("pointerleave", () =>
    page.classList.remove("page-scrollbar-hover"),
);
