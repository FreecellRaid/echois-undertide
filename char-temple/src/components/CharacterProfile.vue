<script setup lang="ts">
import { computed } from "vue";
import {
    SelectRoot,
    SelectTrigger,
    SelectValue,
    SelectIcon,
    SelectContent,
    SelectPortal,
    SelectViewport,
    SelectItem,
    SelectItemText,
} from "reka-ui";
import {
    anchorStatuses,
    isAnchorStatus,
    type AnchorStatus,
    type ProfileKey,
} from "../model";

const props = defineProps<{
    profile: Record<ProfileKey, string> & { anchorStatus: AnchorStatus };
}>();
const emit = defineEmits<{
    edit: [key: ProfileKey, value: string];
    anchorStatus: [value: AnchorStatus];
}>();

function field(key: ProfileKey) {
    return computed({
        get: () => props.profile[key],
        set: (value: string | number) => emit("edit", key, String(value)),
    });
}
const name = field("name");
const age = field("age");
const gender = field("gender");
const appearance = field("appearance");
const background = field("background");
const anchor = field("anchor");
</script>

<template>
    <section class="anchor-profile">
        <h2>人物资料</h2>
        <div class="profile">
            <label
                >姓名<input
                    class="field-name"
                    v-model="name"
                    maxlength="200"
                    autocomplete="off"
                    required
                    placeholder="你是……"
            /></label>
            <label
                >年龄<input
                    class="field-age"
                    v-model="age"
                    type="number"
                    min="0"
                    placeholder="12–16"
            /></label>
            <label
                >性别<input
                    class="field-gender"
                    v-model="gender"
                    maxlength="10000"
            /></label>
        </div>
        <label
            >外貌特征<textarea
                class="field-appearance"
                v-model="appearance"
                rows="2"
                maxlength="10000"
                placeholder="描述你的外貌特征"
            ></textarea>
        </label>
    </section>
    <section class="anchor-story">
        <h2>背景与锚点</h2>
        <label
            >背景故事<textarea
                class="field-background"
                v-model="background"
                rows="3"
                maxlength="10000"
                placeholder="用三五句话写下你的日常，至少包含一个与现实牵绊。"
            ></textarea>
        </label>
        <div class="anchor-fields">
            <label
                >现实锚点<input
                    class="field-anchor"
                    v-model="anchor"
                    maxlength="10000"
                    placeholder="一件随身携带、对你意义非凡的物品"
            /></label>
            <div class="anchor-status-field">
                <span>锚点状态</span>
                <SelectRoot
                    :model-value="
                        anchor.trim() ? profile.anchorStatus : undefined
                    "
                    :disabled="!anchor.trim()"
                    @update:model-value="
                        (value) => {
                            if (isAnchorStatus(value))
                                emit('anchorStatus', value);
                        }
                    "
                >
                    <SelectTrigger
                        class="anchor-status-trigger"
                        aria-label="锚点状态"
                    >
                        <SelectValue placeholder="未填写锚点" />
                        <SelectIcon aria-hidden="true">▾</SelectIcon>
                    </SelectTrigger>
                    <SelectPortal to="#app">
                        <SelectContent
                            class="anchor-status-menu"
                            :body-lock="false"
                            position="popper"
                            :side-offset="4"
                        >
                            <SelectViewport>
                                <SelectItem
                                    v-for="status in anchorStatuses"
                                    :key="status.value"
                                    :value="status.value"
                                    class="anchor-status-option"
                                >
                                    <SelectItemText>{{
                                        status.label
                                    }}</SelectItemText>
                                </SelectItem>
                            </SelectViewport>
                        </SelectContent>
                    </SelectPortal>
                </SelectRoot>
            </div>
        </div>
    </section>
</template>

<style scoped>
.profile {
    display: grid;
    gap: 12px;
    grid-template-columns: 1fr 1fr 1fr;
}

.anchor-fields {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    gap: 0 12px;
}
.anchor-status-field {
    display: grid;
    gap: 5px;
    margin: 9px 0;
    font-size: 14px;
    font-weight: 550;
}
.anchor-status-trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    text-align: start;
}
.anchor-status-trigger:enabled {
    cursor: pointer;
}
.anchor-status-trigger[data-placeholder] {
    color: var(--muted);
}
@supports (field-sizing: content) {
    .field-appearance,
    .field-background {
        field-sizing: content;
        resize: none;
    }
    .field-appearance {
        min-height: calc(2lh + 18px);
    }
    .field-background {
        min-height: calc(3lh + 18px);
    }
}
:global(.anchor-status-menu) {
    z-index: 6;
    width: var(--reka-select-trigger-width);
    max-height: var(--reka-select-content-available-height);
    background: var(--sheet);
    color: var(--ink);
    border: 1px solid var(--rule);
}
.anchor-status-option {
    width: 100%;
    cursor: pointer;
    padding: 7px 10px;
    background-color: var(--sheet);
}
.anchor-status-option[data-highlighted] {
    background: var(--paper);
}
.anchor-status-option[data-state="checked"] {
    font-weight: 700;
}
@media (max-width: 480px) {
    .anchor-fields {
        grid-template-columns: minmax(0, 1fr);
    }
    .profile {
        grid-template-columns: 1fr 1fr;
        gap: 0 12px;
    }
    .profile label:first-child {
        grid-column: 1/-1;
    }
}
</style>
