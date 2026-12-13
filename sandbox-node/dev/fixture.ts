// 修改后刷新页面即可重置本地房间。每个浏览器标签页独立运行。
export const fixture = {
    me: new URLSearchParams(location.search).get('view') === 'pl' ? '阿遥' : 'GM',
    players: ['阿遥', '小满'],
    cards: Object.fromEntries(
        ['阿遥', '小满'].map((name) => [
            name,
            {
                心境表: ['认路', '门外', '回信', '校徽'].map((别名, i) => ({
                    别名,
                    区域: 'pool',
                    原句: [
                        '闭着眼睛也认得回家的路',
                        '门外的脚步停了',
                        '一直等着那封回信',
                        '校徽上还留着一道划痕',
                    ][i],
                })),
                认路: 0,
                门外: 1,
                回信: 1,
                校徽: 1,
            },
        ]),
    ),
    npcs: ['向导'],
    speaker: '调查员',
    local: {} as Record<string, EIJson>,
    global: { 夜次: 1, 梦境深度: 4, 梦的指针: 0 } as Record<string, EIJson>,
};
