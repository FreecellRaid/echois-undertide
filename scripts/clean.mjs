import { rmSync } from "node:fs";
import { artifact, works } from "./works.mjs";

for (const name of Object.keys(works)) rmSync(artifact(name), { force: true });
rmSync("dist/.build", { recursive: true, force: true });
rmSync("dist/dream.html", { force: true });
