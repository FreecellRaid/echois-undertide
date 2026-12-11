<script setup lang="ts">
import { computed } from "vue";
import type { ProfileKey } from "../model";

const props = defineProps<{ profile: Record<ProfileKey, string> }>();
const emit = defineEmits<{ edit: [key: ProfileKey, value: string] }>();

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
        <label
            >现实锚点<input
                class="field-anchor"
                v-model="anchor"
                maxlength="10000"
                placeholder="一件随身携带、对你意义非凡的物品"
        /></label>
    </section>
</template>

<style scoped>
.profile {
    display: grid;
    gap: 12px;
    grid-template-columns: 1fr 1fr 1fr;
}

@media (max-width: 480px) {
    .profile {
        grid-template-columns: 1fr 1fr;
        gap: 0 12px;
    }
    .profile label:first-child {
        grid-column: 1/-1;
    }
}
</style>
