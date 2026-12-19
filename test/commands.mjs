import { join } from "node:path";
import { readFileSync } from "node:fs";

export function loadCommand(name) {
    const file = process.env.UNDERTIDE_STAGE
        ? join(process.env.UNDERTIDE_STAGE, name, "dist/script.js")
        : new URL(`../dist/${name}.js`, import.meta.url);
    return new Function(
        "cmdArgs",
        "character",
        "getAttr",
        "roll",
        "defineJudge",
        readFileSync(file, "utf8"),
    );
}
