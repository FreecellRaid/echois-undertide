import messages from './resources/messages.json' with { type: 'json' };
import { createFragments } from './domain/fragments.ts';
import { createScope } from './domain/scope.ts';
import { createCharacters } from './domain/character.ts';
import { createProgress } from './domain/progress.ts';
import { subscribePanel } from './platform/subscriptions.ts';
import { moodAction } from './domain/mood.ts';
import type { Card } from './types/models.ts';
import { initializeSandbox, createStorage, check, part, token } from './platform/storage.ts';
import { createCommands } from './platform/commands.ts';
import { createInfiltration } from './domain/infiltration.ts';

export async function createPanel(ei = window.EI) {
    await ei.ready;
    await initializeSandbox(ei);
    const storage = createStorage(ei);
    const listeners = new Set<() => void>();
    const changed = () => {
        for (const listener of listeners) listener();
    };
    const scope = createScope(ei, storage, edit, gm, changed);
    const { visibleActors } = scope;
    const commands = createCommands(ei, actor, (name) => cards.character(name), storage);
    const { setMoods, announceFragment } = commands;
    let target = '';
    let identity = ei.me;
    const checks = createChecks(actor, commands);
    const { fragments, deleted, actions } = createFragments(ei, storage, edit, announceFragment);
    let busy = false;
    const reset = () => {
        deleted.clear();
        identity = ei.me;
        checks.clearSelection();
        target = '';
        changed();
    };
    function actor() {
        if (identity !== ei.me) reset();
        return ei.isGM ? target : ei.me;
    }
    function gm() {
        check(ei.isGM, messages.gmRequired);
    }
    // Serialize local clicks.
    async function edit<T>(action: () => Promise<T>, allowSelf = false) {
        if (!allowSelf) gm();
        check(!busy, messages.busy);
        busy = true;
        try {
            return await action();
        } finally {
            busy = false;
        }
    }
    const cards = createCharacters(ei, storage, scope, actor, gm, fragments);
    const { character } = cards;
    const subscriptions = subscribePanel(ei, actor, visibleActors, changed, reset);
    const { watchCharacter, follow } = subscriptions;
    await watchCharacter();
    const {
        actor: currentActor,
        clearSelection,
        toggleMood,
        roll,
        actOnSelection,
        wind,
        autoDry,
        dry,
    } = checks;
    return {
        ...cards,
        visibleActors,
        scopeSettings: scope.scopeSettings,
        setScope: scope.setScope,
        saveSettings: scope.saveSettings,
        ...createProgress(storage, edit, gm),
        watchCharacter,
        onChange(fn: () => void) {
            listeners.add(fn);
            return () => listeners.delete(fn);
        },
        dispose() {
            storage.dispose();
            commands.dispose();
            subscriptions.dispose();
            listeners.clear();
        },
        selectTarget(name: string) {
            gm();
            part(name);
            actor();
            target = name;
            checks.clearSelection();
            follow();
            changed();
        },
        actor: currentActor,
        clearSelection,
        toggleMood,
        roll,
        actOnSelection,
        wind,
        autoDry,
        dry,
        get selection() {
            return checks.selection;
        },
        // 梦境桌面同时打开多张角色卡，共享房间读写与订阅，分别绑定指令目标。
        bindChecks(name: string) {
            part(name);
            const viewer = ei.me;
            const target = () => {
                check(ei.me === viewer && (ei.isGM || ei.me === name), messages.ownActorOnly);
                return name;
            };
            const bound = createCommands(ei, target, character, storage);
            return { checks: createChecks(target, bound), dispose: bound.dispose };
        },
        setMoods,
        ...createInfiltration({ ei, storage, commands, character }),
        ...actions,
    };
}

function createChecks(actor: () => string, commands: ReturnType<typeof createCommands>) {
    const { send, sendRoll } = commands;
    let selected: string[] = [];
    return {
        actor,
        get selection() {
            actor();
            return [...selected];
        },
        clearSelection() {
            selected = [];
        },
        toggleMood(alias: string) {
            check(actor(), messages.chooseActor);
            token(alias);
            if (selected.includes(alias)) selected = selected.filter((a) => a !== alias);
            else {
                check(selected.length < 3, messages.pickLimit);
                selected.push(alias);
            }
        },
        roll({ modifier = 0, extraWet }: { modifier?: number; extraWet?: string } = {}) {
            actor();
            sendRoll(selected, modifier, extraWet);
        },
        actOnSelection(card: Card, modifier = 0) {
            const name = actor();
            check(name && name === card?.name, messages.confirmActor);
            const action = moodAction(card, selected);
            check(action, messages.invalidSelection);
            if (action.wind) send('.wind ' + token(selected[0]));
            else sendRoll(selected, selected.length ? modifier : 0);
            selected = [];
        },
        wind(alias: string) {
            send('.wind ' + token(alias));
        },
        autoDry: (name = actor()) => commands.autoDry(name),
        dry(sunk = false) {
            send(sunk ? '.dry sunk' : '.dry');
        },
    };
}
