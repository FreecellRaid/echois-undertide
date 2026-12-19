import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const names = ["tide", "wind", "dry"];
for (const name of process.argv.length > 2 ? process.argv.slice(2) : names) {
    if (!names.includes(name)) throw new Error("未知指令 " + name);
    const project = new URL(name + "/", import.meta.url);
    const config = JSON.parse(await readFile(new URL("echois.json", project), "utf8"));
    if (config.fields.command !== name || config.entry !== "dist/script.js")
        throw new Error(name + " 的指令名或构建入口不匹配");

    // 平台执行函数体，打包后显式返回指令结果，保留可单独重跑的判定回调。
    const result = await build({
        absWorkingDir: fileURLToPath(project),
        entryPoints: ["index.ts"],
        bundle: true,
        write: false,
        target: "es2022",
        charset: "utf8",
        format: "iife",
        globalName: "undertide",
        minifyWhitespace: true,
        banner: {
            js: "// 源代码 https://github.com/FreecellRaid/echois-undertide/tree/main/rulescript",
        },
        footer: { js: "return undertide.default();" },
    });
    const script = result.outputFiles[0].text;
    const bytes = Buffer.byteLength(script);
    if (bytes > 10 * 1024) throw new Error(name + " 超出回声岛的脚本大小限制");
    new Function("cmdArgs", "character", "getAttr", "roll", "defineJudge", script);
    const file = process.env.UNDERTIDE_STAGE
        ? join(process.env.UNDERTIDE_STAGE, name, config.entry)
        : fileURLToPath(new URL("../dist/" + name + ".js", import.meta.url));
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, script);
    console.log(name, bytes, "/ 10240 B");
}
