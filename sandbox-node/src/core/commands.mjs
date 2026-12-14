import { check, token } from './storage.mjs';

export function createCommands(ei, actor, character) {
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
    return { send, sendRoll, setMoods, announceFragment };
}
