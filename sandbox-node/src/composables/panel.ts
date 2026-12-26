import messages from '../resources/messages.json' with { type: 'json' };
import { inject, provide, type InjectionKey } from 'vue';
import { useSession, type Panel } from './useSession.ts';
import { useCheck } from './useCheck.ts';
import { useInfiltration } from './useInfiltration.ts';
import { useFragments } from './useFragments.ts';
export function createView(panel: Panel, host: EIApi) {
    const session = useSession(panel, host);
    return composeView(session);
}
export function composeView(session: ReturnType<typeof useSession>) {
    const { panel } = session;
    return {
        ...session,
        ...useCheck(session),
        ...useInfiltration(session),
        ...useFragments(session),
        changeProgress: (key: string, value: number) =>
            session.run(() => panel.setRoom(key, value), messages.progressSaved),
        needsInfiltration: panel.needsInfiltration,
        scopeSettings: panel.scopeSettings,
        previewCharacter: panel.previewCharacter,
        saveSettings: panel.saveSettings,
        setScope: panel.setScope,
    };
}
export type PanelView = ReturnType<typeof createView>;
const key: InjectionKey<PanelView> = Symbol('panel');
export function providePanelView(panel: Panel, host: EIApi) {
    provide(key, createView(panel, host));
}
export function provideWindowView(view: PanelView) {
    provide(key, view);
}
export function usePanelView() {
    const view = inject(key);
    if (!view) throw new Error(messages.missingPanel);
    return view;
}
