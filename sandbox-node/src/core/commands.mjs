import { check, token, path } from './storage.mjs';

export function createCommands(ei, actor, character, roleField) {
    // EI.st and EI.msg share the same throttle. A failed notice must not retry the write.
    let nextNotice = 0;
    async function announceFragment(name, description) {
        const gmSender = ei.isGM;
        const delay = nextNotice - Date.now();
        if (delay > 0) await new Promise((resolve) => setTimeout(resolve, delay));
        try {
            check(
                gmSender === ei.isGM && (gmSender ? !/[%\r\n]/u.test(name) : name === ei.me),
                '发言角色已改变',
            );
            const text = description.trim().replace(/[\r\n]+/gu, ' ');
            ei.msg(
                (gmSender ? '%' + name + '%' : '') +
                    '【' +
                    name +
                    '】获得了怪诞碎片【' +
                    text +
                    '】',
            );
            nextNotice = Date.now() + 1100;
        } catch {
            ei.toast?.('碎片已提交，但公告未发送');
        }
    }
    function send(command) {
        const name = actor();
        check(name, '请先指定角色');
        check(!ei.isGM || !/[%\r\n]/u.test(name), '代骰名称无法用于指令');
        ei.msg((ei.isGM ? '%' + name + '%' : '') + command);
        nextNotice = Date.now() + 1100;
    }
    let drying = false;
    let disposed = false;
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    async function autoDry(name) {
        check(!drying, '正在晾干');
        const viewer = ei.me;
        const gm = ei.isGM;
        function ensureTarget() {
            check(
                !disposed && name && viewer === ei.me && gm === ei.isGM && actor() === name,
                '角色已切换，晾干已停止',
            );
        }
        drying = true;
        try {
            ensureTarget();
            const { moods } = await character(name);
            const pool = moods.filter((m) => m.区域 === 'pool');
            // Never enter the wet phase again after raising a sunk mood.
            for (const [state, phase] of [
                [1, 'wet'],
                [2, 'sunk'],
            ]) {
                let remaining = pool.filter((m) => m.state === state).map((m) => m.别名);
                async function pending() {
                    ensureTarget();
                    const states = await Promise.all(
                        remaining.map((alias) => roleField(path(name, alias))),
                    );
                    ensureTarget();
                    return remaining.filter((_, i) => {
                        const value = states[i];
                        if (value === state || value === String(state)) return true;
                        check(
                            value === state - 1 || value === String(state - 1),
                            '心境已改变，晾干已停止',
                        );
                        return false;
                    });
                }
                while (remaining.length) {
                    const delay = nextNotice - Date.now();
                    if (delay > 0) await wait(delay);
                    remaining = await pending();
                    if (!remaining.length) break;
                    ensureTarget();
                    send('.dry ' + phase);
                    // EI.msg has no receipt. Never repeat a command without observed progress.
                    const deadline = Date.now() + 8000;
                    const before = remaining.length;
                    while (remaining.length === before) {
                        check(
                            Date.now() < deadline,
                            '未收到晾干更新，已停止。请核对角色卡和聊天提示。',
                        );
                        await wait(350);
                        remaining = await pending();
                    }
                }
            }
        } finally {
            drying = false;
        }
    }
    function sendRoll(aliases, modifier, extraWet) {
        check(Number.isSafeInteger(modifier), '骰数修正须为整数');
        const args = [...aliases];
        if (modifier) args.push('m' + modifier);
        if (extraWet) args.push('w' + token(extraWet));
        send(['.tide', ...args].join(' '));
    }
    async function setMoods(name, aliases, state) {
        check(ei.isGM || name === ei.me, '只能修改自己的角色');
        check([0, 1, 2].includes(state), '未知心境状态');
        const card = await character(name);
        check(
            aliases.length && aliases.every((a) => card.moods.some((m) => m.别名 === a)),
            '心境不存在',
        );
        const expression = aliases.map((a) => token(a) + '=' + state).join(',');
        check(expression.length <= 200, '平台单次属性写入过长');
        check(ei.isGM || name === ei.me, '观看角色已改变');
        await ei.st(name, expression);
        nextNotice = Date.now() + 1100;
    }
    return {
        send,
        sendRoll,
        setMoods,
        announceFragment,
        autoDry,
        dispose: () => {
            disposed = true;
        },
    };
}
