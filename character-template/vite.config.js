import { imageAssets } from "../scripts/assets.mjs";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import { viteSingleFile } from "vite-plugin-singlefile";
import * as vueExports from "vue";

const runtimeId = "\0echois-vue-runtime";

export default defineConfig({
    plugins: [
        imageAssets(),
        vue(),
        {
            name: "echois-vue-runtime",
            apply: "build",
            enforce: "pre",
            resolveId(id) {
                if (id === "vue") return runtimeId;
            },
            load(id) {
                if (id !== runtimeId) return;
                const bindings = Object.keys(vueExports)
                    .filter((name) => /^[a-zA-Z_$][\w$]*$/.test(name) && name !== "default")
                    .map((name) => `export const ${name} = runtime.${name};`)
                    .join("\n");
                return `const runtime = window.Vue;
if (!runtime) {
    document.querySelector("#app p").textContent = "请在回声岛角色模板中运行此文件。本地预览请使用 pnpm dev。";
    throw new Error("Echo Island Vue runtime unavailable");
}
${bindings}`;
            },
        },
        viteSingleFile(),
    ],
    build: { modulePreload: false, outDir: "../dist/.build/template", emptyOutDir: false },
});
