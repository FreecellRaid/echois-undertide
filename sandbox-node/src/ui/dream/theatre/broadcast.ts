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
    function field(key: () => string) {
        const value = ref("");
        watch(
            [key, viewer],
            ([key], _, cleanup) => {
                value.value = "";
                if (!key) return;
                let active = true,
                    received = false;
                const update = (v: unknown) => {
                    if (active)
                        value.value =
                            typeof v === "string" && v !== "??" && v !== fields.missingValue
                                ? v
                                : "";
                };
                const off = host.subscribe(key, (v) => {
                    received = true;
                    update(v);
                });
                cleanup(() => {
                    active = false;
                    off();
                });
                void host
                    .read(key)
                    .then((v) => {
                        if (!received) update(v);
                    })
                    .catch(() => {});
            },
            { immediate: true },
        );
        return value;
    }
    const role = field(() => "当前.角色.1");
    const speaker = field(() => "当前.发言者");
    const text = field(() => "当前.消息");
    function characterField(key: Ref<string>, property: "显示名称" | "副标题") {
        return field(() =>
            key.value.trim() && !/[.\n\r]/.test(key.value) ? path(key.value, property) : "",
        );
    }
    const calling = computed(() => !role.value.trim());
    const portrait = characterField(role, "显示名称");
    const author = characterField(speaker, "显示名称");
    const subtitle = characterField(speaker, "副标题");
    const scene = field(() => "当前.场景名");
    const rawScene = field(() => "当前.场景图");
    const sceneUrl = computed(() => sceneSource(rawScene.value));
    // 比较宿主查找名。空位与无人发言时两者都可能为空。
    const speaking = computed(() => !calling.value && speaker.value === role.value);
    return { role, portrait, calling, author, subtitle, text, scene, sceneUrl, speaking };
}
