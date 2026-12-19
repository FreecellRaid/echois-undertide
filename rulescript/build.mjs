import { mkdir, readFile, writeFile } from "node:fs/promises";

const directory = new URL("./", import.meta.url);
const output = new URL("dist/", directory);
const header =
    "// 源代码 https://github.com/FreecellRaid/echois-undertide/tree/main/rulescript";
const shared = await readFile(new URL("mood-state.js", directory), "utf8");
await mkdir(output, { recursive: true });

for (const name of ["tide", "wind", "dry"]) {
    const project = new URL(name + "/", directory);
    const config = JSON.parse(
        await readFile(new URL("echois.json", project), "utf8"),
    );
    if (config.fields.command !== name || config.entry !== "dist/script.js")
        throw new Error(name + " 的指令名或构建入口不匹配");
    const file = name + ".js";
    const source = await readFile(new URL(file, directory), "utf8");
    const script = header + "\n\n" + shared.trimEnd() + "\n\n" + source;
    if (Buffer.byteLength(script, "utf8") > 10 * 1024) {
        throw new Error(file + " 超出回声岛的脚本大小限制");
    }
    new Function(
        "cmdArgs",
        "character",
        "getAttr",
        "roll",
        "defineJudge",
        script,
    );
    // 保留原有的集中产物，CLI 还要求入口位于各自的项目目录内。
    await writeFile(new URL(file, output), script);
    await mkdir(new URL("dist/", project), { recursive: true });
    await writeFile(new URL(config.entry, project), script);
}
