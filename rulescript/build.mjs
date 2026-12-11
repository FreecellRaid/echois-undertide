import { mkdir, readFile, writeFile } from "node:fs/promises";

const directory = new URL("./", import.meta.url);
const output = new URL("dist/", directory);
const shared = await readFile(new URL("mood-state.js", directory), "utf8");
await mkdir(output, { recursive: true });

for (const name of ["tide", "wind", "dry"]) {
    const file = name + ".js";
    const source = await readFile(new URL(file, directory), "utf8");
    const script = shared.trimEnd() + "\n\n" + source;
    if (Buffer.byteLength(script, "utf8") > 10 * 1024) {
        throw new Error(file + " 超出回声岛的脚本大小限制");
    }
    new Function("cmdArgs", "character", "getAttr", "roll", "defineJudge", script);
    await writeFile(new URL(file, output), script);
}
