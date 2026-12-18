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
            :aria-label="actor + (flagged ? labels.infiltrationMarker : '')"
            :title="actor + (flagged ? labels.infiltrationMarker : '')"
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
    width: 96px;
    overflow-wrap: anywhere;
    font-weight: 600;
}
.face > button > span,
character {
    display: grid;
    place-items: center;
    width: 76px;
    height: 84px;
    background: #ccd3c5;
    color: #242b28;
    overflow: hidden;
}
.face > button > span {
    margin: 6px auto 9px;
    outline: 1px solid var(--rule);
    outline-offset: 3px;
    transition: transform 0.35s;
}
character {
    transition: filter 0.6s;
}
.infiltrating character {
    filter: invert(1);
}
.infiltrating span {
    box-shadow:
        -3px 0 7px #ff315c88,
        3px 0 7px #00eaff88;
}
.face button:hover span {
    transform: rotate(4deg) translateY(-3px);
}
.face [aria-pressed='true'] span {
    outline: 4px solid var(--gold);
}
character:empty::before {
    content: attr(name);
    font-size: 38px;
    width: 1em;
    overflow: hidden;
    white-space: nowrap;
}

.face {
    position: relative;
}
.add {
    position: static;
}
.remove,
.face i {
    position: absolute;
    border-radius: 50%;
    background: var(--sheet);
}
.remove {
    right: 0;
    top: 0;
    width: 27px;
    height: 27px;
    line-height: 23px;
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
</style>
