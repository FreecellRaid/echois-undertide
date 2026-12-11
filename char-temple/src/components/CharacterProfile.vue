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
    <section id="profile">
        <h2>人物资料</h2>
        <div class="profile">
            <label
                >姓名<input
                    id="name"
                    v-model="name"
                    maxlength="200"
                    autocomplete="off"
            /></label>
            <label
                >年龄<input
                    id="age"
                    v-model="age"
                    type="number"
                    min="12"
                    max="16"
                    placeholder="12–16"
            /></label>
            <label
                >性别<input id="gender" v-model="gender" maxlength="10000"
            /></label>
        </div>
        <label
            >外貌特征<textarea
                id="appearance"
                v-model="appearance"
                rows="2"
                maxlength="10000"
            ></textarea>
        </label>
    </section>
    <section id="story">
        <h2>背景与锚点</h2>
        <label
            >背景故事<textarea
                id="background"
                v-model="background"
                rows="3"
                maxlength="10000"
                placeholder="用三五句话写下日常，以及至少一个与现实世界的牵绊。"
            ></textarea>
        </label>
        <label
            >现实锚点<input
                id="anchor"
                v-model="anchor"
                maxlength="10000"
                placeholder="一件随身携带、对你意义非凡的物品"
        /></label>
    </section>
</template>
