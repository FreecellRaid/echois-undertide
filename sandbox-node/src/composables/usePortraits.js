import { computed, ref, onMounted, onBeforeUnmount, watch } from 'vue';
import {
    table,
    fallback,
    portraitRow,
    readRows,
    empty,
    initializePortraits,
} from '../platform/settings.ts';
const imageWarning = '立绘加载失败，已使用备用形象';
export function usePortraits(ei, name, message, preview) {
    const rows = ref([]),
        defaultImage = ref(''),
        gender = ref('');
    const current = computed(
        () =>
            preview.value?.row ??
            rows.value.find((r) => r.actor === name.value) ??
            portraitRow(name.value),
    );
    const source = ref('');
    const offs = [];
    let revision = 0,
        imageRevision = 0,
        offGender;
    async function refresh() {
        const id = ++revision;
        try {
            const [list, image] = await Promise.all([readRows(ei), ei.read(fallback)]);
            if (id !== revision) return;
            rows.value = list;
            defaultImage.value = empty(image) ? '' : image;
        } catch (e) {
            message.value = e.message;
        }
    }
    watch(
        name,
        async (n) => {
            offGender?.();
            gender.value = '';
            if (!n) return;
            const key = '角色.' + n + '.性别';
            offGender = ei.subscribe(key, (value) => (gender.value = value));
            const value = await ei.read(key);
            if (n === name.value) gender.value = value;
        },
        { immediate: true },
    );
    watch(
        [() => current.value.image, () => preview.value?.fallback ?? defaultImage.value],
        async (urls) => {
            const id = ++imageRevision;
            if (message.value === imageWarning) message.value = '';
            source.value = '';
            if (!urls.some(Boolean)) return;
            // Let the DK finish entering an asset name before calling the rate-limited host.
            await new Promise((resolve) => setTimeout(resolve, 300));
            for (const url of new Set(urls.filter(Boolean))) {
                if (id !== imageRevision) return;
                try {
                    const blob = new Blob([await ei.loadAsset(url)]);
                    const objectUrl = URL.createObjectURL(blob);
                    try {
                        const image = new Image();
                        image.src = objectUrl;
                        await image.decode();
                        if (id === imageRevision) source.value = objectUrl;
                        else URL.revokeObjectURL(objectUrl);
                        return;
                    } catch {
                        URL.revokeObjectURL(objectUrl);
                        if (id === imageRevision) message.value = imageWarning;
                    }
                } catch {
                    if (id === imageRevision) message.value = imageWarning;
                }
            }
        },
        { immediate: true },
    );
    watch(source, (_, old) => {
        if (old) URL.revokeObjectURL(old);
    });
    onMounted(async () => {
        offs.push(ei.subscribe(table, refresh), ei.subscribe(fallback, refresh));
        await refresh();
        await initializePortraits(ei).catch((e) => (message.value = e.message));
    });
    onBeforeUnmount(() => {
        revision++;
        imageRevision++;
        offs.forEach((off) => off());
        offGender?.();
        if (source.value) URL.revokeObjectURL(source.value);
    });
    return { rows, defaultImage, current, gender, source, refresh };
}
