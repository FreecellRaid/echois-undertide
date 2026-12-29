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
    function field(key: () => string, ready?: Ref<boolean>) {
        const value = ref("");
        watch(
            [key, viewer],
            ([key], _, cleanup) => {
                value.value = "";
                if (ready) ready.value = false;
                if (!key) return;
                let active = true,
                    received = false;
                const update = (v: unknown) => {
                    if (!active) return;
                    value.value =
                        typeof v === "string" && v !== "??" && v !== fields.missingValue
                            ? v
                            : "";
                    if (ready) ready.value = true;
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
    function characterField(
        key: Ref<string>,
        property: "显示名称" | "副标题" | "真名" | "假名",
        ready?: Ref<boolean>,
    ) {
        return field(
            () => (key.value.trim() && !/[.\n\r]/.test(key.value) ? path(key.value, property) : ""),
            ready,
        );
    }
    const calling = computed(() => !role.value.trim());
    const portrait = characterField(role, "显示名称");
    // 无卡发言者也有真名。等假名返回后再回退，避免先闪出真名。
    const aliasReady = ref(false);
    const alias = characterField(speaker, "假名", aliasReady);
    const realName = characterField(speaker, "真名");
    const author = computed(() => (aliasReady.value ? alias.value || realName.value : ""));
    const subtitle = characterField(speaker, "副标题");
    const scene = field(() => "当前.场景名");
    const rawScene = field(() => "当前.场景图");
    const sceneUrl = computed(() => sceneSource(rawScene.value));
    // 比较宿主查找名。空位与无人发言时两者都可能为空。
    const speaking = computed(() => !calling.value && speaker.value === role.value);
    return { role, portrait, calling, author, subtitle, text, scene, sceneUrl, speaking };
}
