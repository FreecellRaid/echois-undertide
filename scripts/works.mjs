import { dirname } from "node:path";
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";

export const works = {
    template: { group: "template", dir: "character-template" },
    tide: { group: "script", dir: "rulescript/tide" },
    wind: { group: "script", dir: "rulescript/wind" },
    dry: { group: "script", dir: "rulescript/dry" },
    card: { group: "frame", dir: "sandbox-node" },
    dream: { group: "frame", dir: "sandbox-node/dream" },
    abyss: { group: "frame", dir: "sandbox-node/abyss" },
};

export function readConfig(dir, local = false) {
    return JSON.parse(readFileSync(`${dir}/echois${local ? ".local" : ""}.json`, "utf8"));
}

function project(name) {
    assert.ok(Object.hasOwn(works, name), "未知作品 " + name);
    const { group, dir } = works[name];
    const config = readConfig(dir);
    if (group === "frame") {
        assert.ok(config.sbid && config.nodeId, dir + " 缺少作品或节点绑定");
        assert.equal(config.entry, "build/index.html");
    } else {
        assert.ok(config.id && config.fields.ruleId, dir + " 缺少原稿或规则绑定");
        assert.equal(config.entry, group === "script" ? "dist/script.js" : "dist/index.html");
        if (group === "script") assert.equal(config.fields.command, name);
    }
    return { group, dir, config };
}

// CLI 要求入口位于项目内。沿用原配置，在独立目录中按 entry 放置单文件。
export function withStage(action) {
    mkdirSync("dist/.build", { recursive: true });
    const stage = mkdtempSync("dist/.build/run-");
    try {
        return action(stage);
    } finally {
        rmSync(stage, { recursive: true, force: true });
    }
}

export function prepareProject(name, stage) {
    const { dir, config } = project(name);
    const root = stage + "/" + name;
    const file = root + "/" + config.entry;
    mkdirSync(dirname(file), { recursive: true });
    copyFileSync(dir + "/echois.json", root + "/echois.json");
    return { root, file };
}

export function checkWork(name, file = artifact(name)) {
    const { group, dir, config } = project(name);
    const content = readFileSync(file, "utf8");
    const link = "https://github.com/FreecellRaid/echois-undertide/tree/main/" + dir.split("/")[0];
    const header = group === "script" ? "// 源代码 " + link : "<!-- 源代码 " + link + " -->";
    assert.equal(content.split("\n", 1)[0].trimEnd(), header, file + " 缺少源码链接");
    if (group !== "script") {
        assert.doesNotMatch(
            content,
            /<script\b[^>]*\bsrc=|<link\b[^>]*\brel=["']stylesheet["']/i,
            file + " 仍依赖外部脚本或样式",
        );
        assert.match(content, /<script\b/i);
    }
    return { group, dir, config, content };
}

export function artifact(name) {
    return "dist/" + name + (works[name].group === "script" ? ".js" : ".html");
}
