import { moodAction } from './panel.mjs';
import { computed, inject, onBeforeUnmount, onMounted, provide, ref } from 'vue';

const viewKey = Symbol('undertide panel view');

export function providePanelView(panel, EI) {
    const gm = ref(false),
        names = ref([]),
        name = ref(''),
        card = ref(null),
        selected = ref([]);
    const progress = ref({}),
        event = ref(null),
        wet = ref([]),
        fragment = ref(''),
        story = ref('');
    const busy = ref(false),
        message = ref(''),
        pointerStep = ref(1);
    let viewer,
        off,
        revision = 0;
    async function refresh() {
        const version = ++revision;
        const actors = await panel.visibleActors();
        if (version !== revision) return;
        gm.value = EI.isGM;
        if (viewer !== EI.me) {
            name.value = '';
            viewer = EI.me;
        }
        const target = gm.value ? panel.actor() : actors.includes(name.value) ? name.value : EI.me;
        if (gm.value && !actors.includes(target) && actors.length) {
            panel.selectTarget(actors[0]);
            return;
        }
        const viewing = actors.includes(target) ? target : (actors[0] ?? '');
        if (name.value !== viewing) {
            card.value = null;
            fragment.value = story.value = '';
            wet.value = [];
            name.value = viewing;
            if (!gm.value) await panel.watchCharacter(viewing);
            if (version !== revision) return;
        }
        names.value = actors;
        const [next, room, active] = await Promise.all([
            viewing ? panel.character(viewing) : null,
            panel.progress(),
            panel.infiltration(),
        ]);
        if (version !== revision) return;
        if (card.value?.request?.id !== next?.request?.id && next?.request)
            wet.value = [...next.request.aliases];
        wet.value = wet.value.filter((a) => next?.wet.includes(a));
        if (event.value?.id !== active?.id) {
            story.value = '';
            pointerStep.value = 1;
        }
        card.value = next;
        progress.value = room;
        event.value = active;
        selected.value = panel.selection;
    }
    function reload() {
        refresh().catch((e) => (message.value = e.message));
    }
    onMounted(() => {
        off = panel.onChange(reload);
        reload();
    });
    onBeforeUnmount(() => {
        ++revision;
        off?.();
    });
    async function run(action, success = '') {
        if (busy.value) return;
        busy.value = true;
        message.value = '';
        try {
            await action();
            await refresh();
            message.value = success;
        } catch (e) {
            message.value = e.message;
        } finally {
            busy.value = false;
        }
    }
    function switchTo(target) {
        card.value = null;
        wet.value = [];
        fragment.value = story.value = '';
        if (gm.value) panel.selectTarget(target);
        else {
            name.value = target;
            return panel.watchCharacter(target);
        }
    }
    function trigger() {
        return gm.value
            ? panel.beginInfiltration(name.value, [...wet.value])
            : panel.requestInfiltration(name.value, [...wet.value]);
    }
    async function saveFragment() {
        if (gm.value) await panel.saveFragment(name.value, { description: fragment.value.trim() });
        else await panel.addPersonalFragment(name.value, fragment.value);
        fragment.value = '';
    }
    function changeProgress(key, value) {
        return run(() => panel.setRoom(key, value), '进度已保存');
    }
    const canAct = computed(() => gm.value || (card.value && name.value === EI.me));
    const action = computed(() => moodAction(card.value, selected.value));
    const actionLabel = computed(() => {
        if (!action.value) return '请取消失效心境';
        if (action.value.wind) return '风干';
        return selected.value.length ? (gm.value ? '代骰' : '检定') : '硬撑';
    });
    provide(viewKey, {
        action,
        actionLabel,
        gm,
        names,
        name,
        card,
        selected,
        busy,
        message,
        progress,
        event,
        wet,
        fragment,
        story,
        pointerStep,
        canAct,
        changeProgress,
        needsInfiltration: panel.needsInfiltration,
        scopeSettings: panel.scopeSettings,
        setScope: panel.setScope,
        selectActor: (target) => run(() => switchTo(target)),
        toggleMood: (alias) =>
            run(() => {
                panel.toggleMood(alias);
                if (card.value.infiltrationDue && card.value.wet.includes(alias)) {
                    const rest = wet.value.filter((a) => a !== alias);
                    wet.value =
                        panel.selection.includes(alias) && rest.length < 3
                            ? [...rest, alias]
                            : rest;
                }
            }),
        actOnSelection: (modifier = 0) =>
            run(() => panel.actOnSelection(card.value, modifier), actionLabel.value + '指令已发送'),
        dry: (sunkOnly) => run(() => panel.dry(sunkOnly), '晾干指令已发送'),
        submitDream: (aliases, text, requestId) => {
            const target = name.value;
            const active = event.value;
            return run(
                async () => {
                    if (!gm.value) {
                        await panel.requestInfiltration(target, aliases, text);
                        if (panel.actor() === target)
                            for (const alias of panel.selection) panel.toggleMood(alias);
                        return;
                    }
                    if (active && active.name !== target)
                        throw new Error('请先处理 ' + active.name + ' 的渗透');
                    const id =
                        active?.id ||
                        (await panel.beginInfiltration(target, aliases, text, requestId));
                    await panel.finishInfiltration(id, { description: text });
                    if (panel.actor() === target)
                        for (const alias of panel.selection) panel.toggleMood(alias);
                },
                gm.value ? '渗透已结算' : '已交给守梦人',
            );
        },
        startInfiltration: () => run(trigger, gm.value ? '渗透已开始' : '已提交渗透'),
        finishInfiltration: () =>
            run(
                () =>
                    panel.finishInfiltration(event.value.id, {
                        description: story.value,
                        pointerDelta: pointerStep.value,
                    }),
                '渗透已结算',
            ),
        cancelInfiltration: () => run(() => panel.cancelInfiltration(event.value.id)),
        updateFragment: (record) => run(() => panel.saveFragment(name.value, record)),
        removeFragment: (id) => run(() => panel.removeFragment(name.value, id)),
        recordFragment: () => run(saveFragment, '已记录碎片'),
    });
}
export function usePanelView() {
    const view = inject(viewKey);
    if (!view) throw new Error('面板界面需要由 App 挂载');
    return view;
}
