import { readFileSync } from "node:fs";

export const commands = {};
for (const name of ["tide", "wind", "dry"]) {
    const file = new URL(`../rulescript/${name}/dist/script.js`, import.meta.url);
    commands[name] = new Function(
        "cmdArgs",
        "character",
        "getAttr",
        "roll",
        "defineJudge",
        readFileSync(file, "utf8"),
    );
}
