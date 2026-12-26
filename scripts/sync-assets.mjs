import { createHash } from "node:crypto";
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { hash, manifest, scan } from "./assets.mjs";

async function upload(key, bytes, postId, token) {
    const response = await fetch("https://s1.echois.fun/parse/functions/botLibraryUpload", {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(30000),
        headers: { "Content-Type": "application/json", "X-Bot-Token": token },
        body: JSON.stringify({
            postId,
            cate: "materials",
            file: {
                name: basename(key),
                base64: bytes.toString("base64"),
                md5: createHash("md5").update(bytes).digest("hex"),
            },
        }),
    });
    if (!response.ok) throw Error("HTTP " + response.status);
    const data = await response.json();
    const link = data?.result?.link;
    const name = typeof link === "string" && link.split(/[?#]/)[0].split("/").pop();
    if (!name || name === "echois-" || !/^[-\w.]+$/.test(name)) throw Error("未获得有效站内引用");
    return name.startsWith("echois-") ? name : "echois-" + name;
}

export async function syncAssets(mode, root = ".", env = process.env) {
    const records = manifest(root);
    const file = join(root, "assets/manifest.json");
    const pending = [];
    for (const [key, path] of scan(root)) {
        const bytes = readFileSync(path);
        const digest = hash(bytes);
        if (records[key]?.hash === digest) continue;
        const manual = extname(key).toLowerCase() === ".avif" || bytes.length > 10 * 1024 * 1024;
        console.log(manual ? "需手动核对" : "待同步", key, digest);
        pending.push({ key, path, digest, manual });
    }
    console.log("待同步图片", pending.length);
    if (!pending.length || mode === "preview") return;
    if (mode !== "upload" || pending.some((item) => item.manual))
        throw Error("请先同步图片或手动填写映射");
    const { ECHOIS_ROOM_ID: room, ECHOIS_BOT_TOKEN: token } = env;
    if (!room || !token) throw Error("需要 ECHOIS_ROOM_ID 和 ECHOIS_BOT_TOKEN");
    for (const { key, path, digest } of pending) {
        const bytes = readFileSync(path);
        if (hash(bytes) !== digest) throw Error("扫描后图片被修改 " + key);
        try {
            const src = await upload(key, bytes, room, token);
            records[key] = { hash: digest, src };
            writeFileSync(file + ".tmp", JSON.stringify(records, null, 4) + "\n");
            renameSync(file + ".tmp", file);
            console.log("已同步", key, src);
        } catch (error) {
            console.error("同步中断，请核对房主素材库和映射后再重试", key);
            throw error;
        }
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const args = process.argv.slice(2);
    const modes = new Map([
        ["--dry-run", "preview"],
        ["--check", "check"],
    ]);
    if (args.length > 1 || (args.length && !modes.has(args[0])))
        throw Error("参数错误，仅支持 --dry-run 或 --check");
    await syncAssets(args.length ? modes.get(args[0]) : "upload");
}
