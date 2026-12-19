export function fixture() {
    const data = new Map([
        ['角色.玩家', ['甲', '乙']],
        ['梦的指针', 2],
    ]);
    for (const name of ['甲', '乙']) {
        const rows = ['一', '二', '三', '四'].map((alias, i) => ({
            简称: alias,
            心境: alias,
            面向: '亮面',
            状态: '湿格',
            区域: i === 3 ? '成长圈' : '潮汐池',
        }));
        data.set('角色.' + name + '.心境表', rows);
        data.set('角色.' + name + '.渗透豁免', '');
    }
    const messages = [];
    const ei = {
        me: '甲',
        get isGM() {
            return this.me === 'GM';
        },
        now: { players: ['甲', '乙'] },
        subscribe: () => () => {},
        read: async (k) => structuredClone(data.get(k)),
        assign: async (k, v) => {
            if (typeof k === 'string') data.set(k, v);
            else
                for (const [key, value] of Object.entries(k)) {
                    const [, , field, alias] = key.split('.');
                    if (field === '心境表' && alias)
                        data
                            .get(key.split('.').slice(0, 3).join('.'))
                            .find((r) => r.简称 === alias).状态 = value;
                    else data.set(key, value);
                }
        },
        msg: (m) => messages.push(m),
    };
    return { data, ei, messages };
}
