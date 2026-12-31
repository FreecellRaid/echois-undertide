import { computed, ref, watch, type Ref } from "vue";
import { path } from "../../../platform/storage.ts";
import fields from "../../../resources/fields.json" with { type: "json" };

function sceneSource(raw: string) {
    const value = raw.trim();
    if (!value.startsWith("#")) return value;
    const name = value.slice(1);
    if (!/^[^/\\?#:\s"'<>]+\.(?:webp|png|jpe?g|gif|avif|bmp|svg)$/i.test(name)) return "";
    return name.startsWith("echois-") ? name : "echois-" + name;
}

export function useBroadcast(host: EIApi, viewer: Ref<string>) {
    function field(
        source: () => string,
        { property, template }: { property?: "显示名称" | "副标题"; template?: string } = {},
    ) {
        const value = ref("");
        watch(
            [source, viewer],
            ([name], _, cleanup) => {
                value.value = "";
                if (!name) return;
                // 查找名无法拼成单一路径时，仍可让宿主解析发言者模板。
                let key = name;
                if (property) {
                    key = name.trim() && !/[.\n\r]/.test(name) ? path(name, property) : "";
                }
                if (!key && !template) return;
                let active = true,
                    received = false;
                const update = (v: unknown) => {
                    if (active) value.value = typeof v === "string" ? v : "";
                };
                const off =
                    key &&
                    host.subscribe(key, (v) => {
                        received = true;
                        update(v);
                    });
                cleanup(() => {
                    active = false;
                    if (off) off();
                });
                const initial = template ? host.parse(template) : host.read(key);
                void initial
                    .then((v) => {
                        if (!received) update(v);
                    })
                    .catch(() => {});
            },
            { immediate: true },
        );
        // 发言信息保留原文，由终端按字段精确判断占位符。
        if (template) return value;
        return computed(() =>
            value.value === "??" || value.value === fields.missingValue ? "" : value.value,
        );
    }
    const role = field(() => "当前.角色.1");
    const speaker = field(() => "当前.发言者", { template: "${当前.发言者}" });
    const text = field(() => "当前.消息");
    const calling = computed(() => !role.value.trim());
    const portrait = field(() => role.value, { property: "显示名称" });
    const displayName = field(() => speaker.value, {
        property: "显示名称",
        template: "${角色.${当前.发言者}.显示名称}",
    });
    const title = field(() => speaker.value, {
        property: "副标题",
        template: "${角色.${当前.发言者}.副标题}",
    });
    const author = computed(() => (displayName.value === "??" ? speaker.value : displayName.value));
    const subtitle = computed(() => (title.value === "??" ? "" : title.value));
    const scene = field(() => "当前.场景名");
    const rawScene = field(() => "当前.场景图");
    const sceneUrl = computed(() => sceneSource(rawScene.value));
    // 比较宿主查找名。空位与无人发言时两者都可能为空。
    const speaking = computed(() => !calling.value && speaker.value === role.value);
    return { role, portrait, calling, author, subtitle, text, scene, sceneUrl, speaking };
}
