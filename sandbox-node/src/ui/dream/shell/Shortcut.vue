<script setup lang="ts">
import Icon from "../../card/components/Solar.vue";
defineProps<{ app: string; icon: string }>();
</script>
<template>
    <svg class="shortcut" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">
        <g v-if="app === 'folder'">
            <path fill="#35296d" d="M2 5h12v2h2v2h13v4h2v16H1V6h1z" />
            <path fill="#ffcc60" d="M3 7h10v2h2v2h12v4H3zM3 15h26v12H3z" />
            <path fill="#ffefab" d="M3 14h26v10H4v3H3z" />
            <path fill="#ec8b76" d="M13 18h2v1h2v-1h3v4h-2v2h-3v-2h-2z" />
        </g>
        <g v-else-if="app === 'stage'">
            <path fill="#312357" d="M2 3h28v21h-8v3h4v3H6v-3h4v-3H2z" />
            <path fill="#ebdeff" d="M4 5h24v17H4zM12 24h8v3h-8z" />
            <path fill="#634eaf" d="M6 7h20v12H6z" />
            <path fill="#95f9fc" d="M7 8h17v3h-5v2h-6v3H7z" />
            <path fill="#ff97ce" d="M21 19h4v2h-4z" />
        </g>
        <g v-else-if="app === 'portrait'">
            <path fill="#3f2868" d="M4 2h24v28H4z" />
            <path fill="#fefbff" d="M6 4h20v24H6z" />
            <path fill="#84d5ed" d="M8 6h16v18H8z" />
            <path fill="#6b4fa8" d="M12 11h2V9h5v2h2v7h-2v2h3v2h2v2H8v-2h2v-2h4v-2h-2z" />
            <path fill="#ffdeb8" d="M14 13h5v4h-5z" />
        </g>
        <g v-else-if="app === 'clock'">
            <circle cx="16" cy="16" r="14" fill="#ffe7ac" stroke="#443071" stroke-width="2" />
            <circle cx="16" cy="16" r="11" fill="#fff9ee" />
            <path d="M16 6v10l7 4" stroke="#56427c" fill="none" stroke-width="2" />
            <path d="M14 14h4v4h-4z" fill="#ea649e" />
        </g>
        <g v-else-if="app === 'pet'">
            <path
                fill="#ffe7f7"
                stroke="#513377"
                stroke-width="2"
                d="M6 13V4h6v7h8V4h6v10h3v11H3V13z"
            />
            <path fill="#583764" d="M9 15h3v5H9zm11 0h3v5h-3zm-6 5h4v2h-4z" />
            <path fill="#ff9ccc" d="M6 20h4v2H6zm16 0h4v2h-4z" />
        </g>
        <Icon v-else :icon="icon" width="31" height="31" style="color: #ede6ff" />
        <path fill="white" stroke="#443778" d="M1 22h9v9H1z" />
        <path fill="#392f84" d="M3 24h5v5H7v-2l-3 3-2-2 3-3H3z" />
    </svg>
</template>
