<script setup lang="ts">
import fields from '../../../resources/fields.json' with { type: 'json' };

defineProps({ gender: String });
</script>
<template>
    <svg viewBox="0 0 240 340" fill="currentColor" aria-hidden="true">
        <g transform="rotate(-27 120 170)">
            <!-- Bent legs, bare feet and trailing sleeves -->
            <path
                d="M92 190 Q109 181 121 193 L178 222 Q189 228 179 239 L121 285 Q118 291 124 305 Q125 316 117 311 L100 289 Q96 283 104 276 L150 233 L94 222 Z"
            />
            <path
                d="M79 190 Q91 176 110 186 L144 224 Q150 229 144 241 L91 271 Q84 277 88 293 Q84 300 79 291 L71 269 Q70 262 79 257 L119 230 L83 214Z"
            />
            <path
                d="M105 114 C69 108 70 154 41 148 Q25 144 11 128 L7 129 Q16 152 39 162 Q65 174 86 144Z"
            />
            <path
                d="M105 99 L128 108 Q122 123 140 132 L135 155 L115 163 Q101 178 116 191 L134 206 Q105 231 70 204 C62 171 71 128 101 115Z"
            />
            <path
                v-if="gender === fields.female"
                d="M76 162 Q56 175 33 165 Q34 185 55 194 L42 198 Q77 237 143 216 L111 176Z"
            />
            <path
                v-else-if="gender !== fields.male"
                d="M78 155 Q59 179 44 182 L59 191 L49 201 Q91 216 118 203 L108 180Z"
            />
            <path
                d="M120 124 Q135 124 141 145 L157 161 Q178 153 187 134 L191 124 L194 126 L193 137 L204 131 Q203 139 192 145 Q171 181 151 179 L118 151Z"
            />
            <path
                d="M105 101 Q96 64 130 60 Q163 58 162 94 L166 105 L160 105 Q158 123 144 119 L122 109 L106 123Z"
            />
            <g class="hair">
                <path
                    d="M108 119 Q82 98 96 74 L87 76 Q94 57 111 54 L101 48 Q128 50 136 44 L136 51 Q161 51 173 75 L163 71 L170 94 L153 83 L157 97 Q139 85 128 82Z"
                />
                <path
                    v-if="gender === fields.female"
                    d="M123 61 C84 47 93 20 51 19 Q84 33 74 47 Q58 24 36 42 C76 29 50 88 99 100 Q65 92 56 63 Q56 115 116 114Z"
                />
                <path
                    v-else-if="gender !== fields.male"
                    d="M112 62 Q82 43 75 35 Q86 62 67 53 Q78 80 96 80 Q76 82 64 72 Q85 110 111 103Z"
                />
            </g>
        </g>
    </svg>
</template>
<style scoped>
.hair {
    transform-origin: 120px 88px;
    animation: drift 6s ease-in-out infinite alternate;
}
@keyframes drift {
    to {
        transform: skewX(6deg);
    }
}
</style>
