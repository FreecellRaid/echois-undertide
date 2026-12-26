import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { hash, imageAssets, manifest } from "../scripts/assets.mjs";
import { syncAssets } from "../scripts/sync-assets.mjs";

function fixture(t) {
    const root = mkdtempSync(join(realpathSync(tmpdir()), "undertide-images-"));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    for (const dir of ["assets/images", "local/assets/images", "app"])
        mkdirSync(join(root, dir), { recursive: true });
    const put = (file, value) => writeFileSync(join(root, file), value);
    put("assets/manifest.json", "{}");
    put("assets/images/a.png", "a");
    put("local/assets/images/a.png", "preview");
    put("local/assets/images/private.jpg", "private");
    return { root, put };
}

test("图片预检不上传，逐项保存，失败后仅重传未同步项", async (t) => {
    const { root, put } = fixture(t);
    put("assets/images/b.webp", "b");
    const env = { ECHOIS_ROOM_ID: "room", ECHOIS_BOT_TOKEN: "bot" };
    const calls = [];
    t.mock.method(globalThis, "fetch", async (url, options) => {
        const { postId, cate, file } = JSON.parse(options.body);
        assert.equal(postId, "room");
        assert.equal(cate, "materials");
        assert.equal(options.headers["X-Bot-Token"], "bot");
        calls.push(file.name);
        if (calls.length === 2) return new Response(null, { status: 403 });
        return Response.json({
            result: { link: "https://example.org/echois-" + file.name + "?x=1" },
        });
    });
    await syncAssets("preview", root, env);
    await assert.rejects(syncAssets("check", root, env), /手动填写/);
    await assert.rejects(syncAssets("upload", root, {}), /ECHOIS_ROOM_ID/);
    assert.deepEqual(calls, []);
    await assert.rejects(syncAssets("upload", root, env), /403/);
    assert.deepEqual(manifest(root), { "images/a.png": { hash: hash("a"), src: "echois-a.png" } });
    await syncAssets("upload", root, env);
    await syncAssets("check", root, env);
    assert.deepEqual(calls, ["a.png", "b.webp", "b.webp"]);
});

test("开发预览优先使用本机图片，正式构建只保留站内引用", async (t) => {
    const { root, put } = fixture(t);
    const vite = createRequire(new URL("../sandbox-node/package.json", import.meta.url))("vite");
    const config = { root: join(root, "app"), configFile: false, logLevel: "silent" };
    put("app/main.js", 'import src from "echois-image:images/a.png"; console.log(src)');
    const server = await vite.createServer({
        ...config,
        plugins: [imageAssets()],
        server: { fs: { allow: [root] }, middlewareMode: true, hmr: false },
        optimizeDeps: { noDiscovery: true },
    });
    try {
        const result = await server.transformRequest("/main.js");
        assert.match(result.code, /local\/assets\/images\/a.png/);
    } finally {
        await server.close();
    }
    const build = async () => {
        const result = await vite.build({
            ...config,
            plugins: [imageAssets()],
            build: { write: false, rolldownOptions: { input: join(root, "app/main.js") } },
        });
        return result.output[0].code;
    };
    await assert.rejects(build(), /缺少图片映射/);
    put(
        "assets/manifest.json",
        JSON.stringify({ "images/a.png": { hash: hash("a"), src: "echois-one.png" } }),
    );
    const code = await build();
    assert.match(code, /echois-one.png/);
    assert.doesNotMatch(code, /preview|base64|local\/assets/);
    put("assets/images/a.png", "changed");
    await assert.rejects(build(), /图片已变更/);
    rmSync(join(root, "assets/images/a.png"));
    assert.equal(await build(), code);
});
