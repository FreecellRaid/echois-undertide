import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { artifact, checkWork, works } from "./works.mjs";

const requested = process.argv.slice(2);
const names = requested.length ? requested : Object.keys(works);
const tests = new Set();
const ids = new Set();
const rules = new Set();
const outputs = new Map();

function run(command, ...args) {
    execFileSync(command, args, { stdio: "inherit" });
}

// 同组作品一起构建时，共享一次类型检查。
const scripts = names.filter((name) => works[name]?.group === "script");
const bothFrames = names.includes("card") && names.includes("abyss");
for (const name of names) {
    assert.ok(Object.hasOwn(works, name), "未知作品 " + name);
    const { group, dir } = works[name];
    if (group === "template") {
        run("pnpm", "--dir", dir, "bundle");
        tests.add("test/creator.test.mjs");
    } else if (group === "script") {
        if (name === scripts[0]) {
            run(
                "pnpm",
                "--dir",
                "rulescript",
                "exec",
                "tsc",
                "-p",
                scripts.length === 1 ? name : ".",
            );
            run(process.execPath, "rulescript/build.mjs", ...scripts);
        }
        tests.add("test/" + name + ".test.mjs");
    } else {
        const abyss = name === "abyss";
        if (!bothFrames || name === "card") {
            run(
                "pnpm",
                "--dir",
                "sandbox-node",
                "exec",
                "vue-tsc",
                "-p",
                bothFrames ? "." : "tsconfig." + name + ".json",
            );
        }
        run(
            "pnpm",
            "--dir",
            "sandbox-node",
            "exec",
            "vite",
            "build",
            ...(abyss ? ["--mode", "abyss"] : []),
        );
        run("echois", "frame", "build", dir);
        tests.add("sandbox-node/test/panel.test.mjs");
        if (abyss) tests.add("sandbox-node/test/abyss.test.mjs");
    }
    run("echois", group, "lint", dir);
    const { config, content } = checkWork(name);
    const id = config.sbid ?? config.id;
    assert.ok(!ids.has(id), dir + " 与其他作品重复绑定");
    ids.add(id);
    if (config.fields) rules.add(config.fields.ruleId);
    outputs.set(artifact(name), content);
}
assert.ok(rules.size <= 1, "模板和指令的规则绑定不一致");
run(process.execPath, "--experimental-strip-types", "--test", ...tests);

// 只在本次所选作品全部通过后更新集中目录。
mkdirSync("dist", { recursive: true });
for (const [file, content] of outputs) {
    writeFileSync(file, content);
    console.log(file, Buffer.byteLength(content), "B");
}
