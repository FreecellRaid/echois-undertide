<script setup lang="ts">
defineProps<{ name: string }>();
</script>

<template>
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <g fill="currentColor" opacity=".26">
            <rect
                v-if="name === 'preset'"
                x="3"
                y="3"
                width="18"
                height="18"
                rx="4"
            />
            <path
                v-else-if="name === 'keyword'"
                d="m3 20 5-1L20 7l-4-4L4 15Z"
            />
            <path
                v-else-if="name === 'choose'"
                d="M12 6C8 3 4 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-2-1-6-2-10 1Z"
            />
            <circle v-else cx="12" cy="12" r="10" />
        </g>
        <g
            stroke="currentColor"
            stroke-width="1.65"
            stroke-linecap="round"
            stroke-linejoin="round"
        >
            <template v-if="name === 'preset'">
                <rect x="3" y="3" width="18" height="18" rx="4" />
                <path d="M7 7h.01M12 12h.01M17 17h.01" stroke-width="3" />
            </template>
            <path
                v-else-if="name === 'keyword'"
                d="m3 20 5-1L20 7l-4-4L4 15Zm10-14 5 5"
            />
            <path
                v-else-if="name === 'undo'"
                d="m8 5-5 5 5 5m-4-5h10a5 5 0 0 1 0 10"
            />
            <path
                v-else-if="name === 'choose'"
                d="M12 6C8 3 4 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-2-1-6-2-10 1Zm0 0v14"
            />
            <path v-else-if="name === 'close'" d="m8 8 8 8m0-8-8 8" />
            <path v-else-if="name === 'submit'" d="m7 12 3 3 7-7" />
        </g>
    </svg>
</template>
