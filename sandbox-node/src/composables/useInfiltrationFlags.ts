import { onScopeDispose, ref, watch } from 'vue';
import { moodFields } from '@undertide/core';
import { path } from '../platform/storage.ts';
import type { PanelView } from './panel.ts';

// 4 路房间与观看者、3 路当前角色。深海手记另留 3 路立绘和性别。
// 梦境 98 再留 7 路演出和立绘，最多 4 张独立窗口各 3 路。
const reserved = { card: 7, abyss: 10, dream: 26 };
const fields = [moodFields.moods, moodFields.exemptions];

export function useInfiltrationFlags(
    { host, names, card, name, viewer, busy, needsInfiltration }: PanelView,
    layout: keyof typeof reserved,
) {
    const limit = Math.floor((32 - reserved[layout]) / fields.length);
    const flagged = ref(new Set<string>());
    const visible = ref(host.visible !== false);
    onScopeDispose(host.onVisible((show) => (visible.value = show)));

    watch(
        [() => JSON.stringify(names.value), name, viewer, visible],
        (_, __, cleanup) => {
            const others = names.value.filter((n) => n !== name.value);
            flagged.value = new Set(others.filter((n) => flagged.value.has(n)));
            if (!visible.value || !others.length) return;
            const offs: (() => void)[] = [];
            const overflow: string[] = [];
            const pending = new Map<string, ReturnType<typeof setTimeout>>();
            const revisions = new Map<string, number>();
            let stopped = false;
            let timer: ReturnType<typeof setTimeout> | undefined;
            // 当前角色由 session.run 回读，DK 在独立窗口结算的角色也要立即核对。
            // 宿主可能只通知子路径，或该角色已超出订阅额度。
            const stopAfterRun = layout === 'dream' ? watch(busy, (running) => {
                if (!running) {
                    for (const actor of flagged.value) void refresh(actor);
                }
            }) : undefined;
            cleanup(() => {
                stopAfterRun?.();
                stopped = true;
                clearTimeout(timer);
                pending.forEach((id) => clearTimeout(id));
                offs.forEach((off) => off());
            });

            async function refresh(n: string) {
                const revision = (revisions.get(n) ?? 0) + 1;
                revisions.set(n, revision);
                let due = false;
                try {
                    due = await needsInfiltration(n);
                } catch {
                    // 失去权限或角色数据异常时撤下该头像的提示。
                }
                if (stopped || revisions.get(n) !== revision) return;
                if (due) flagged.value.add(n);
                else flagged.value.delete(n);
            }
            function schedule(n: string) {
                if (stopped || pending.has(n)) return;
                pending.set(
                    n,
                    setTimeout(() => {
                        pending.delete(n);
                        void refresh(n);
                    }, 16),
                );
            }

            for (const n of others) {
                if (offs.length < limit * fields.length) {
                    const pair: (() => void)[] = [];
                    try {
                        for (const field of fields)
                            pair.push(host.subscribe(path(n, field), () => schedule(n)));
                        offs.push(...pair);
                        void refresh(n);
                        continue;
                    } catch {
                        // 部分订阅失败时归还已占用的路径，改用低频刷新。
                        pair.forEach((off) => off());
                    }
                }
                overflow.push(n);
            }
            async function scanOverflow() {
                for (const n of overflow) {
                    if (stopped) return;
                    await refresh(n);
                }
                if (!stopped) timer = setTimeout(scanOverflow, 6000);
            }
            if (overflow.length) void scanOverflow();
        },
        { immediate: true },
    );
    return (n: string) =>
        n === name.value
            ? card.value?.name === n && card.value.infiltrationDue
            : flagged.value.has(n);
}
