import { dirname, resolve } from "node:path";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, renameSync } from "node:fs";
import { artifact, checkWork, works, withStage, prepareProject } from "./works.mjs";

const requested = process.argv.slice(2);
const names = requested.length ? requested : [...Object.keys(works), "dream"];
const tests = new Set();
const ids = new Set();
const rules = new Set();
const outputs = new Map();

withStage((stage) => {
    const env = { ...process.env, UNDERTIDE_STAGE: resolve(stage) };
    function run(command, ...args) {
        execFileSync(command, args, { stdio: "inherit", env });
    }

    // 同组作品一起构建时，共享一次类型检查。
    const scripts = names.filter((name) => works[name]?.group === "script");
    const frames = names.filter((name) => name === "dream" || works[name]?.group === "frame");
    for (const name of names) {
        // 梦核版暂未绑定作品，只生成本地产物，不进入发布清单。
        const dream = name === "dream";
        assert.ok(dream || Object.hasOwn(works, name), "未知作品 " + name);
        const { group, dir } = dream ? { group: "frame", dir: "sandbox-node" } : works[name];
        const { root, file } = dream
            ? { root: resolve(stage, name), file: resolve(stage, name, "dream.html") }
            : prepareProject(name, stage);
        if (group === "template") {
            run("pnpm", "--dir", dir, "bundle", "--outDir", resolve(dirname(file)));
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
            if (name === frames[0]) {
                run(
                    "pnpm",
                    "--dir",
                    "sandbox-node",
                    "exec",
                    "vue-tsc",
                    "-p",
                    frames.length > 1 || dream ? "." : "tsconfig." + name + ".json",
                );
            }
            run(
                "pnpm",
                "--dir",
                "sandbox-node",
                "exec",
                "vite",
                "build",
                "--outDir",
                resolve(root, "vite"),
                ...(abyss || dream ? ["--mode", name] : []),
            );
            run("echois", "frame", "build", root + "/vite/index.html", "--out", file);
            tests.add("sandbox-node/test/panel.test.mjs");
            if (dream) tests.add("sandbox-node/test/dream.test.mjs");
            if (abyss) tests.add("sandbox-node/test/abyss.test.mjs");
        }
        run("echois", group, "lint", dream ? file : root);
        if (dream) {
            const html = readFileSync(file, "utf8");
            assert.ok(
                html.includes("loadFont") &&
                    html.includes("WenQuanYi_Bitmap_Song_16px") &&
                    html.includes("WenQuanYi_Bitmap_Song_13px") &&
                    !html.includes("data:font/woff2") &&
                    !/<script[^>]+src=|<link[^>]+stylesheet/i.test(html),
            );
            outputs.set("dist/dream.html", { file, bytes: Buffer.byteLength(html) });
            continue;
        }
        const { config, content } = checkWork(name, file);
        const id = config.sbid ?? config.id;
        assert.ok(!ids.has(id), dir + " 与其他作品重复绑定");
        ids.add(id);
        if (config.fields) rules.add(config.fields.ruleId);
        outputs.set(artifact(name), { file, bytes: Buffer.byteLength(content) });
    }
    assert.ok(rules.size <= 1, "模板和指令的规则绑定不一致");
    run(process.execPath, "--experimental-strip-types", "--test", ...tests);

    // 只在本次所选作品全部通过后更新集中目录。
    for (const [output, { file, bytes }] of outputs) {
        renameSync(file, output);
        console.log(output, bytes, "B");
    }
});
