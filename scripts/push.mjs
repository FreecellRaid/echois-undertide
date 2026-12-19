import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
    copyFileSync,
    renameSync,
    writeFileSync,
    existsSync,
    mkdtempSync,
    readFileSync,
    rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkWork, readConfig, prepareProject, withStage } from "./works.mjs";

const name = process.argv[2];
const { group, dir, config, content } = checkWork(name);
assert.ok(
    existsSync(dir + "/echois.local.json"),
    dir + " 缺少本机基线，请按 README 的发布流程拉取并核对原稿",
);
const local = readConfig(dir, true);
assert.ok(process.env.ECHOIS_TOKEN, "需要环境变量 ECHOIS_TOKEN");

function cli(...args) {
    const result = spawnSync("echois", [group, ...args, "--json"], { encoding: "utf8" });
    if (result.error) throw result.error;
    const response = JSON.parse(result.stdout || "{}");
    if (result.status !== 0 || !response.ok) {
        const error = response.error;
        throw new Error(
            error
                ? [error.code, error.message, error.hint].filter(Boolean).join(" ")
                : "回声岛 CLI 未返回有效回执",
        );
    }
    return response;
}

// 只读拉到独立目录，避免 pull 改写源码或将新版本误认为上次同步的基线。
function readFrame() {
    const temp = mkdtempSync(join(tmpdir(), "undertide-frame-"));
    try {
        cli("pull", config.sbid, "--node", config.nodeId, "--dir", temp);
        const binding = readConfig(temp);
        assert.equal(binding.sbid, config.sbid);
        assert.equal(binding.nodeId, config.nodeId);
        return { ...readConfig(temp, true), code: readFileSync(join(temp, binding.entry), "utf8") };
    } finally {
        rmSync(temp, { recursive: true, force: true });
    }
}

if (group === "frame") {
    assert.ok(!local.trial && local.codeHash, "请先核对本人作品和本机基线");
    const before = readFrame();
    assert.ok(
        before.codeHash === local.codeHash || before.code === content,
        "云端代码已更改，请先比对",
    );
} else {
    assert.equal(local.id, config.id, "原稿与本机基线不匹配");
    assert.ok(local.revision, "本机缺少原稿版本");
}
withStage((stage) => {
    const { root, file } = prepareProject(name, stage);
    const baseline = dir + "/echois.local.json";
    const staged = root + "/echois.local.json";
    writeFileSync(file, content);
    copyFileSync(baseline, staged);
    const saved = cli("push", root);
    console.log("已提交到回声岛", saved.url, "revision", saved.revision);
    const updated = readConfig(root, true);
    assert.ok(saved.revision && saved.revision === updated.revision, "保存回执与本机版本不一致");
    if (group === "frame") {
        assert.equal(saved.sbid, config.sbid);
        assert.ok(!saved.trial && !updated.trial);
        assert.equal(readConfig(root).nodeId, config.nodeId);
        const after = readFrame();
        for (const key of ["versionId", "ver", "revision"]) assert.equal(after[key], saved[key]);
        assert.equal(after.codeHash, updated.codeHash);
        assert.ok(after.code === content, "云端代码与本次构建不一致");
        console.log("已核对沙盒版本和代码", saved.ver, saved.versionId);
    } else {
        assert.equal(saved.id, config.id);
        assert.equal(updated.id, config.id);
        console.log("已核对当前稿 ID 和版本，公开及审核请在网页操作");
    }
    // 只有回执和绑定验证通过后才替换原作品的本机基线。
    assert.deepEqual(readConfig(dir, true), local, "本机基线在发布期间已更改，请核对云端");
    renameSync(staged, baseline);
});
