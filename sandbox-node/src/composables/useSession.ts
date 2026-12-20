import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { Card } from '../types/models.ts';
import type { createPanel } from '../panel.ts';
export type Panel = Awaited<ReturnType<typeof createPanel>>;
export type Session = ReturnType<typeof useSession>;
export function useSession(panel: Panel, host: EIApi) {
    const gm = ref(false),
        names = ref<string[]>([]),
        name = ref(''),
        card = ref<Card | null>(null);
    const progress = ref({ dreamDepth: 0, dreamPointer: 0 }),
        viewer = ref('');
    const busy = ref(false),
        message = ref('');
    let pendingRefresh = false;
    let off: (() => void) | undefined,
        revision = 0;
    async function refresh() {
        const version = ++revision;
        const actors = await panel.visibleActors();
        if (version !== revision) return;
        gm.value = host.isGM;
        if (viewer.value !== host.me) {
            card.value = null;
            name.value = '';
            viewer.value = host.me;
        }
        const target = gm.value
            ? panel.actor()
            : actors.includes(name.value)
              ? name.value
              : host.me;
        if (gm.value && !actors.includes(target) && actors.length) {
            panel.selectTarget(actors[0]);
            if (version !== revision) return;
        }
        const viewing = actors.includes(target) ? target : (actors[0] ?? '');
        // 在异步切换订阅前同步更新可见名单，避免用旧权限绑定头像。
        names.value = actors;
        if (name.value !== viewing) {
            card.value = null;
            name.value = viewing;
            if (!gm.value) await panel.watchCharacter(viewing);
            if (version !== revision) return;
        }
        const [next, room] = await Promise.all([
            viewing ? panel.character(viewing) : null,
            panel.progress(),
        ]);
        if (version !== revision) return;
        card.value = next;
        progress.value = room;
    }
    const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));
    const reload = () =>
        refresh().catch((e) => {
            message.value = errorText(e);
        });
    onMounted(() => {
        off = panel.onChange(() => {
            if (busy.value) pendingRefresh = true;
            else void reload();
        });
        void reload();
    });
    onBeforeUnmount(() => {
        ++revision;
        off?.();
        panel.dispose();
    });
    async function run(action: () => unknown, success = '') {
        if (busy.value) return;
        busy.value = true;
        message.value = '';
        try {
            await action();
            message.value = success;
        } catch (e) {
            message.value = errorText(e);
        } finally {
            pendingRefresh = false;
            await reload();
            busy.value = false;
            if (pendingRefresh) void reload();
        }
    }
    function selectActor(target: string) {
        return run(() => {
            if (gm.value) panel.selectTarget(target);
            else {
                card.value = null;
                name.value = target;
                return panel.watchCharacter(target);
            }
        });
    }
    const canAct = computed(() => gm.value || Boolean(card.value && name.value === viewer.value));
    return {
        panel,
        host,
        viewer,
        gm,
        names,
        name,
        card,
        canAct,
        progress,
        busy,
        message,
        run,
        selectActor,
    };
}
