import { readFileSync } from "node:fs";

export function loadCommand(name) {
    const file = new URL(`../rulescript/${name}/dist/script.js`, import.meta.url);
    return new Function(
        "cmdArgs",
        "character",
        "getAttr",
        "roll",
        "defineJudge",
        readFileSync(file, "utf8"),
    );
}
