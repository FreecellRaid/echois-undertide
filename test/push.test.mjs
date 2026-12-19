import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import {
    copyFileSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
    readdirSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import { artifact, readConfig, works } from "../scripts/works.mjs";

// 真实 CLI 只访问回环地址。独立工作目录中使用合成基线，不读取作者令牌和本机版本。
test("六个发布入口使用已验证产物，失败不覆盖基线，成功后回写版本", async (t) => {
    const cwd = mkdtempSync(join(tmpdir(), "undertide-push-"));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    mkdirSync(join(cwd, "dist"));
    let respond;
    const server = createServer(async (req, res) => {
        let body = "";
        req.setEncoding("utf8");
        for await (const chunk of req) body += chunk;
        const result = respond(req.url.split("/").at(-1), JSON.parse(body));
        res.end(JSON.stringify(result ? { result } : { error: "CONFLICT" }));
    });
    await new Promise((ok, fail) => server.once("error", fail).listen(0, "127.0.0.1", ok));
    t.after(() => server.close());
    const env = {
        ...process.env,
        ECHOIS_TOKEN: "ea_test",
        ECHOIS_API_URL: "http://127.0.0.1:" + server.address().port,
    };
    for (const [name, { dir, group }] of Object.entries(works)) {
        const target = join(cwd, dir);
        mkdirSync(target, { recursive: true });
        copyFileSync(dir + "/echois.json", target + "/echois.json");
        copyFileSync(artifact(name), join(cwd, artifact(name)));
        const code = readFileSync(artifact(name), "utf8");
        const { id, sbid, nodeId } = readConfig(dir);
        const local =
            group === "frame"
                ? { revision: 1, codeHash: "test", versionId: "v1", ver: 1 }
                : { id, revision: "old" };
        writeFileSync(target + "/echois.local.json", JSON.stringify(local));
        let revision = 1;
        let payload;
        let reject = false;
        respond = (method, body) => {
            if (method === "authorGetWork")
                return {
                    sbid,
                    id: "v1",
                    latestVersionId: "v1",
                    ver: 1,
                    revision,
                    data: { list: [{ type: "V3CodeFrame", uuid: nodeId, props: { code } }] },
                };
            payload = body;
            if (reject) return null;
            if (method === "authorSaveAsset") return { id, revision: "new" };
            if (method === "authorSaveWork")
                return { sbid, versionId: "v1", ver: 1, revision: ++revision };
        };
        const push = () =>
            promisify(execFile)(process.execPath, [resolve("scripts/push.mjs"), name], {
                cwd,
                env,
            });
        if (name === "template") {
            reject = true;
            await assert.rejects(push(), /CONFLICT/);
            assert.deepEqual(readConfig(target, true), local);
            reject = false;
        }
        await push();
        assert.equal(payload.expectedRevision, local.revision);
        assert.equal(payload.id ?? payload.sbid, id ?? sbid);
        assert.ok(
            (payload.fields?.code ??
                payload.fields?.creatorHtml ??
                payload.data.list[0].props.code) === code,
            name,
        );
        assert.equal(readConfig(target, true).revision, group === "frame" ? 2 : "new");
        assert.deepEqual(readdirSync(join(cwd, "dist/.build")), []);
    }
});
