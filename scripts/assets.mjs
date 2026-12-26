import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { extname, join, resolve } from "node:path";

const extensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"]);
export const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");

function imageKey(key) {
    return (
        extensions.has(extname(key).toLowerCase()) &&
        !/[\\?#\x00-\x1f]/.test(key) &&
        key.split("/").every((part) => part && !part.startsWith("."))
    );
}

export function scan(root, dev = false) {
    const files = new Map();
    function visit(dir, prefix) {
        for (const item of readdirSync(dir, { withFileTypes: true })) {
            if (item.name.startsWith(".")) continue;
            const path = join(dir, item.name);
            const key = prefix + item.name;
            if (item.isDirectory()) visit(path, key + "/");
            else if (item.isFile() && extensions.has(extname(key).toLowerCase())) {
                if (!imageKey(key)) throw Error("图片路径包含特殊字符 " + key);
                files.set(key, path);
            }
        }
    }
    for (const folder of dev ? ["assets", "local/assets"] : ["assets"]) {
        const base = join(root, folder);
        if (existsSync(base)) visit(base, "");
    }
    return files;
}

export function manifest(root) {
    const file = join(root, "assets/manifest.json");
    const records = JSON.parse(readFileSync(file, "utf8"));
    if (!records || typeof records !== "object" || Array.isArray(records))
        throw Error("图片映射应为对象");
    for (const [key, item] of Object.entries(records)) {
        if (
            !imageKey(key) ||
            typeof item?.hash !== "string" ||
            !/^[a-f0-9]{64}$/.test(item.hash) ||
            typeof item.src !== "string" ||
            !/^echois-[^/\\\s"'<>?#]+$/.test(item.src)
        )
            throw Error("无效图片映射 " + key);
    }
    return records;
}

// 使用静态模块导入，由 Vite 处理开发预览的 URL 和文件更新。
export function imageAssets() {
    const prefix = "echois-image:";
    let root, dev, records, files;
    return {
        name: "undertide-images",
        enforce: "pre",
        configResolved(config) {
            root = resolve(config.root, "..");
            dev = config.command === "serve";
        },
        buildStart() {
            if (!dev) {
                records = manifest(root);
                files = scan(root);
            }
        },
        resolveId(id) {
            if (!id.startsWith(prefix)) return;
            const key = id.slice(prefix.length);
            if (!imageKey(key)) throw Error("无效图片路径 " + key);
            if (!dev) return "\0" + id;
            const path = scan(root, true).get(key);
            if (!path) throw Error("找不到本地图片 " + key);
            return path + "?url";
        },
        load(id) {
            if (!id.startsWith("\0" + prefix)) return;
            const key = id.slice(prefix.length + 1);
            const record = records[key];
            if (!record) throw Error("缺少图片映射，请先同步 " + key);
            const path = files.get(key);
            if (path && hash(readFileSync(path)) !== record.hash)
                throw Error("图片已变更，请重新同步 " + key);
            return "export default " + JSON.stringify(record.src);
        },
    };
}
