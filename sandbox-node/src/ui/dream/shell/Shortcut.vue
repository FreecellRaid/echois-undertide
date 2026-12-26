<script setup lang="ts">
import type { App } from "./windows.ts";
defineProps<{ app: Exclude<App, "sheet"> }>();
</script>
<template>
    <svg
        class="shortcut"
        viewBox="0 0 24 24"
        shape-rendering="crispEdges"
        fill="#35295f"
        aria-hidden="true"
    >
        <g v-if="app === 'folder'">
            <path d="M1 4h1V3h8v1h2v2h10v1h1v14H1z" />
            <path fill="#ffa65a" d="M2 5h1V4h6v1h2v2h10v3H2z" />
            <path fill="#fff8eb" d="M4 8h16v3H4z" />
            <path fill="#ffcb60" d="M2 10h20v10H2z" />
            <path fill="#fff2a1" d="M2 10h20v1H3v8H2z" />
            <path fill="#ec797c" d="M10 13h2v1h1v-1h2v3h-1v1h-1v1h-1v-1h-1v-1h-1z" />
        </g>
        <g v-else-if="app === 'stage'">
            <path d="M1 3h1V2h20v1h1v15h-1v1h-6v1h3v2H5v-2h3v-1H1z" />
            <path fill="#eee4ff" d="M2 3h20v15H2zM9 19h6v1H9z" />
            <path fill="#ad99dc" d="M21 4h1v14H2v-1h19zM6 20h12v1H6z" />
            <path d="M4 5h16v10H4z" />
            <path fill="#7264c7" d="M5 6h14v8H5z" />
            <path fill="#92f2ff" d="M5 6h13v1h-4v1h-3v2H8v1H5z" />
            <path fill="#ff84b3" d="M17 16h3v1h-3z" />
        </g>
        <g v-else-if="app === 'portrait'">
            <path d="M3 1h18v22H3z" />
            <path fill="#fff9ef" d="M4 2h16v20H4z" />
            <path fill="#90dcf7" d="M5 3h14v15H5z" />
            <path fill="#6b4fa8" d="M8 8h1V6h2V5h3v1h2v2h1v6h-2v1h2v1h1v2H6v-2h1v-1h3v-1H8z" />
            <path fill="#ffdeb8" d="M10 10h2V9h1v1h2v3h-1v1h-3v-1h-1z" />
            <path fill="#ff9fcd" d="M11 15h3v1h-1v1h-1v-1h-1z" />
        </g>
        <g v-else-if="app === 'clock'">
            <path
                d="M8 1h8v1h2v1h2v2h1v2h1v2h1v6h-1v2h-1v2h-2v2h-2v1h-2v1H9v-1H7v-1H5v-2H3v-2H2v-2H1V9h1V7h1V5h1V3h2V2h2z"
            />
            <path
                fill="#9881da"
                d="M8 2h8v1h2v1h1v1h1v2h1v2h1v6h-1v2h-1v2h-2v1h-1v1h-2v1H9v-1H7v-1H5v-2H4v-1H3v-2H2V9h1V7h1V5h1V4h1V3h2z"
            />
            <path fill="#f5dfff" d="M8 2h8v1h2v1H8v1H6v2H5v2H4v6H2V9h1V7h1V5h1V4h1V3h2z" />
            <path
                d="M9 4h6v1h2v1h1v1h1v2h1v6h-1v2h-1v1h-1v1h-2v1H9v-1H7v-1H6v-1H5v-2H4V9h1V7h1V6h1V5h2z"
            />
            <path
                fill="#fff6ef"
                d="M9 5h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H9v-1H7v-1H6v-2H5V9h1V7h1V6h2z"
            />
            <path fill="#83edf2" d="M12 5h3v1h2v1h1v2h1v3h-7z" />
            <path d="M11 6h2v5h4v2h-6zM6 11h1v2H6zm5 6h2v1h-2z" />
            <path fill="#ff6499" d="M11 11h2v2h-2z" />
        </g>
        <g v-else-if="app === 'pet'">
            <path d="M4 10V3h1V2h4v1h1v6h4V3h1V2h4v1h1v7h2v2h1v7h-2v2H3v-2H1v-7h1v-2z" />
            <path fill="#ffe7f7" d="M5 11V3h4v7h6V3h4v8h2v1h1v6h-2v2H4v-2H2v-6h1v-1z" />
            <path d="M6 13h2v3H6zm10 0h2v3h-2zm-6 3h1v1h2v-1h1v1h-1v1h-2v-1h-1z" />
            <path fill="#ff9ccc" d="M6 5h2v5H6zm10 0h2v5h-2zM4 16h3v1H4zm13 0h3v1h-3z" />
        </g>
        <g v-else>
            <path d="M2 3h20v19H2z" />
            <path fill="#c5b4fb" d="M3 4h18v17H3z" />
            <path fill="#f7efff" d="M3 4h18v1H4v15H3z" />
            <path d="M5 8h14v2H5zm0 4h14v2H5zm0 4h14v2H5zM7 6h4v5H7zm7 5h4v4h-4zm-5 4h4v5H9z" />
            <path fill="#ff91bc" d="M8 7h2v3H8zm2 9h2v3h-2z" />
            <path fill="#8af7ef" d="M15 12h2v2h-2z" />
        </g>
        <path d="M0 16h8v8H0z" />
        <path fill="white" d="M1 17h6v6H1z" />
        <path d="M2 18h4v4H5v-2H4v1H3v1H2v-2h1v-1H2z" />
    </svg>
</template>
