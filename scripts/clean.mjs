import { rmSync } from "node:fs";
import { artifact, works } from "./works.mjs";

for (const [name, { dir, group }] of Object.entries(works)) {
    rmSync(artifact(name), { force: true });
    rmSync(dir + "/dist", { recursive: true, force: true });
    if (group === "frame") rmSync(dir + "/build", { recursive: true, force: true });
}
