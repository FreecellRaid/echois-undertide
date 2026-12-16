import { createFragments } from './domain/fragments.ts';
import { createScope } from './domain/scope.ts';
import { createCharacters } from './domain/character.ts';
import { createProgress } from './domain/progress.ts';
import { subscribePanel } from './platform/subscriptions.ts';
import { moodAction } from './domain/mood.ts';
import type { Card } from './types/models.ts';
import {
    createStorage,
    progressDefaults,
    scopeKey,
    grants,
    check,
    optionalValue,
    part,
    token,
} from './platform/storage.ts';
import { createCommands } from './platform/commands.ts';
import { createInfiltration } from './domain/infiltration.ts';

export async function createPanel(ei = window.EI) {
    await ei.ready;
    const storage = createStorage(ei);
    const listeners = new Set<() => void>();
    const changed = () => {
        for (const listener of listeners) listener();
    };
    const scope = createScope(ei, storage, edit, gm, changed);
    const { visibleActors, canSeeAll } = scope;
    const { roleField } = storage;
    const commands = createCommands(ei, actor, (name) => character(name), roleField);
    const { send, sendRoll, setMoods, announceFragment } = commands;
    if (ei.isGM) {
        const defaults = { ...progressDefaults, [scopeKey]: '', [grants]: [] };
        const missing: Record<string, EIJson> = {};
        for (const [key, value] of Object.entries(defaults)) {
            // A declared variable may intentionally contain null or an empty string.
            if (Object.hasOwn(ei.localVariables ?? {}, key)) continue;
            if (optionalValue(await ei.read(key, 'scope')) == null) missing[key] = value;
        }
        if (Object.keys(missing).length) await ei.assign(missing, 'scope');
    }
    let target = '';
    let identity = ei.me;
    let selected: string[] = [];
    const { fragments, deleted, actions } = createFragments(ei, storage, edit, announceFragment);
    let busy = false;
    const reset = () => {
        deleted.clear();
        identity = ei.me;
        selected = [];
        target = '';
        changed();
    };
    function actor() {
        if (identity !== ei.me) reset();
        return ei.isGM ? target : ei.me;
    }
    function gm() {
        check(ei.isGM, '此操作需要 DK');
    }
    // Serialize local clicks.
    async function edit<T>(action: () => Promise<T>, allowSelf = false) {
        if (!allowSelf) gm();
        check(!busy, '上一项操作仍在进行');
        busy = true;
        try {
            return await action();
        } finally {
            busy = false;
        }
    }
    const cards = createCharacters(ei, storage, scope, actor, gm, fragments);
    const { character } = cards;
    const subscriptions = subscribePanel(ei, storage, actor, visibleActors, changed, reset);
    const { watchCharacter, follow } = subscriptions;
    await watchCharacter();
    return {
        actor,
        ...cards,
        visibleActors,
        scopeSettings: scope.scopeSettings,
        setScope: scope.setScope,
        grantView: scope.grantView,
        saveSettings: scope.saveSettings,
        ...createProgress(storage, edit, canSeeAll),
        watchCharacter,
        onChange(fn: () => void) {
            listeners.add(fn);
            return () => listeners.delete(fn);
        },
        dispose() {
            commands.dispose();
            subscriptions.dispose();
            listeners.clear();
        },
        selectTarget(name: string) {
            gm();
            part(name);
            actor();
            target = name;
            selected = [];
            follow();
            changed();
        },
        get selection() {
            actor();
            return [...selected];
        },
        clearSelection() {
            actor();
            selected = [];
            changed();
        },
        toggleMood(alias: string) {
            check(actor(), '请先选择角色');
            token(alias);
            if (selected.includes(alias)) selected = selected.filter((a) => a !== alias);
            else {
                check(selected.length < 3, '最多选择三个心境');
                selected.push(alias);
            }
            changed();
        },
        roll({ modifier = 0, extraWet }: { modifier?: number; extraWet?: string } = {}) {
            actor();
            sendRoll(selected, modifier, extraWet);
        },
        actOnSelection(card: Card, modifier = 0) {
            const name = actor();
            check(name && name === card?.name, '请确认当前角色');
            const action = moodAction(card, selected);
            check(action, '请取消已失效的心境');
            if (action.wind) send('.wind ' + token(action.aliases[0]));
            else sendRoll(action.aliases, action.aliases.length ? modifier : 0);
            selected = selected.filter((a) => !action.aliases.includes(a));
            changed();
        },
        wind(alias: string) {
            send('.wind ' + token(alias));
        },
        autoDry: (name = actor()) => commands.autoDry(name),
        dry(sunk = false) {
            send(sunk ? '.dry sunk' : '.dry');
        },
        setMoods,
        ...createInfiltration({ ei, storage, commands, character, fragments }),
        ...actions,
    };
}
