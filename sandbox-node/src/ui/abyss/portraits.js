import { computed, ref, onMounted, onBeforeUnmount, watch } from 'vue';
const table = '潮汐角色立绘',
    fallback = '潮汐默认立绘';
const imageWarning = '立绘加载失败，已使用备用形象';
const fields = ['角色', '图片', '缩放', '横向偏移', '纵向偏移'];
const empty = (value) => value == null || value === '未知变量' || value === '??';
export function portraitRow(name) {
    return { 角色: name, 图片: '', 缩放: 1, 横向偏移: 0, 纵向偏移: 0 };
}
async function readRows(ei) {
    const raw = await ei.read(table);
    if (empty(raw) || raw === '') return [];
    if (Array.isArray(raw)) return [...raw];
    if (raw.startsWith('[object Object]')) {
        return Promise.all(
            raw
                .split('[object Object]')
                .slice(1)
                .map(async (_, i) => {
                    const row = portraitRow('');
                    for (const key of fields) {
                        const value = await ei.read(table + '.' + (i + 1) + '.' + key);
                        if (!empty(value)) row[key] = value;
                    }
                    return row;
                }),
        );
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw Error('请检查潮汐角色立绘表格');
    return parsed;
}
export function usePortraits(ei, name, message) {
    const rows = ref([]),
        defaultImage = ref(''),
        gender = ref(''),
        preview = ref(null);
    const current = computed(
        () =>
            preview.value?.row ??
            rows.value.find((r) => r.角色 === name.value) ??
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
            preview.value = null;
            if (!n) return;
            const key = '角色.' + n + '.性别';
            offGender = ei.subscribe(key, (value) => (gender.value = value));
            const value = await ei.read(key);
            if (n === name.value) gender.value = value;
        },
        { immediate: true },
    );
    watch(
        [() => current.value.图片, () => preview.value?.fallback ?? defaultImage.value],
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
        if (!ei.isGM || ei.me !== 'GM') return;
        const missing = {};
        if (empty(await ei.read(fallback))) missing[fallback] = '';
        if (empty(await ei.read(table)))
            missing[table] = [...ei.now.players, ...(ei.now.npcs ?? [])].map(portraitRow);
        if (Object.keys(missing).length)
            await ei.assign(missing).catch((e) => (message.value = e.message));
    });
    onBeforeUnmount(() => {
        revision++;
        imageRevision++;
        offs.forEach((off) => off());
        offGender?.();
        if (source.value) URL.revokeObjectURL(source.value);
    });
    async function save(row, image) {
        if (!ei.isGM) throw Error('仅 DK 可配置立绘');
        const patch = { [fallback]: image };
        if (row.角色) {
            const list = await readRows(ei);
            const i = list.findIndex((r) => r.角色 === row.角色);
            if (i < 0) list.push({ ...row });
            else list[i] = { ...row };
            patch[table] = list;
        }
        await ei.assign(patch);
        await refresh();
    }
    return { rows, defaultImage, current, gender, source, preview, save };
}
