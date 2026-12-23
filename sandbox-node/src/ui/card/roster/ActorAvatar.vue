<script setup lang="ts">
import labels from '../../../resources/labels.json' with { type: 'json' };

import { shape } from '../../shared/avatar.ts';
defineProps({
    actor: { type: String, required: true },
    focus: String,
    flagged: Boolean,
    busy: Boolean,
    admin: Boolean,
    changed: Boolean,
    saving: Boolean,
});
defineEmits(['select', 'remove']);
</script>
<template>
    <div class="face">
        <button
            :aria-pressed="focus === actor"
            :class="{ infiltrating: flagged }"
            :aria-label="actor + (flagged ? ' · ' + labels.infiltration : '')"
            :title="actor + (flagged ? ' · ' + labels.infiltration : '')"
            :disabled="busy || saving"
            @click="$emit('select')"
        >
            <span :style="{ borderRadius: shape(actor) }">
                <character :name="actor" mode="default"></character>
            </span>
            <div class="actor-name">{{ actor }}</div>
        </button>
        <button
            v-if="admin"
            class="remove"
            :aria-label="labels.removeActor + actor"
            :disabled="saving"
            @click="$emit('remove')"
        >
            ×
        </button>
        <i v-if="changed" :title="labels.unsaved"></i>
    </div>
</template>
<style scoped>
.face > button:first-child {
    width: var(--actor-width);
    overflow-wrap: anywhere;
    font-weight: 600;
}
.face > button > span,
character {
    display: grid;
    place-items: center;
    width: var(--portrait-width);
    height: var(--portrait-height);
    overflow: hidden;
}
.face > button > span {
    background: #ccd3c5;
    color: #242b28;
    margin: 6px auto 9px;
    outline: 1px solid var(--rule);
    outline-offset: 3px;
}
character {
    background: #e4d8b6;
    color: var(--accent-ink);
    font-family: var(--serif);
    transition: filter 0.6s;
}
.infiltrating character {
    filter: invert(1);
}
.infiltrating span {
    box-shadow: 0 0 0 3px var(--alert);
}
.face button:hover span,
.face [aria-pressed='true'] span {
    outline: 4px solid var(--gold);
}
character:empty::before {
    content: attr(name);
    font-size: 24px;
    width: 1em;
    overflow: hidden;
    white-space: nowrap;
}

.face {
    position: relative;
}
.actor-name {
    font: 14px/1.5 system-ui;
}
.face [aria-pressed='true'] .actor-name {
    font-weight: bold;
    color: var(--accent);
}

.remove,
.face i {
    position: absolute;
    border-radius: 50%;
}
.remove {
    background: var(--sheet);
    right: 0;
    top: 0;
    width: 22px;
    height: 22px;
    line-height: 18px;
    border: 1px solid var(--rule);
}
.face i {
    background: var(--gold);
    width: 12px;
    height: 12px;
    left: 6px;
    top: 6px;
    box-shadow: 0 0 0 2px var(--paper);
}
@media (max-width: 570px) {
    .face > button > span {
        margin-bottom: 5px;
    }
    .remove {
        right: -2px;
    }
    .actor-name {
        white-space: nowrap;
        text-overflow: ellipsis;
        overflow: hidden;
        font-size: 13px;
    }
    character:empty::before {
        font-size: 19px;
    }
}
</style>
