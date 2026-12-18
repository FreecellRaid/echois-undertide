import messages from '../resources/messages.json' with { type: 'json' };
import type { Ref } from 'vue';
import type { Portrait } from '../types/models.ts';
import { computed, ref, onMounted, onBeforeUnmount, watch } from 'vue';
import {
    observePortraits,
    readPortraits,
    observeGender,
    portraitRow,
    initializePortraits,
} from '../platform/settings.ts';
const imageWarning = messages.imageFailed;
export function usePortraits(
    ei: EIApi,
    name: Ref<string>,
    message: Ref<string>,
    preview: Ref<{ row?: Portrait; fallback: string } | null>,
    enabled = true,
) {
    const rows = ref<Portrait[]>([]),
        defaultImage = ref(''),
        gender = ref('');
    const current = computed(
        () =>
            preview.value?.row ??
            rows.value.find((r) => r.actor === name.value) ??
            portraitRow(name.value),
    );
    const source = ref('');
    const state = { rows, defaultImage, current, gender, source, refresh };
    const offs: (() => void)[] = [];
    let revision = 0,
        imageRevision = 0,
        offGender: (() => void) | undefined;
    async function refresh() {
        const id = ++revision;
        try {
            const { list, image } = await readPortraits(ei);
            if (id !== revision) return;
            rows.value = list;
            defaultImage.value = image;
        } catch (e) {
            message.value = (e as Error).message;
        }
    }
    if (!enabled) return state;
    watch(
        name,
        async (n) => {
            offGender?.();
            gender.value = '';
            if (!n) return;
            offGender = observeGender(
                ei,
                n,
                (value) => {
                    if (n === name.value) gender.value = value;
                },
                (e) => (message.value = e.message),
            );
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
        offs.push(...observePortraits(ei, refresh));
        await refresh();
        await initializePortraits(ei).catch((e) => (message.value = (e as Error).message));
    });
    onBeforeUnmount(() => {
        revision++;
        imageRevision++;
        offs.forEach((off) => off());
        offGender?.();
        if (source.value) URL.revokeObjectURL(source.value);
    });
    return state;
}
