// 修改后刷新页面即可重置本地房间。每个浏览器标签页独立运行。
const art = import.meta.env.MODE === 'abyss';
const moods = [
    '认路',
    '门外',
    '回信',
    '校徽',
    ...(art
        ? [
              '初雪',
              '拾贝',
              '耳语',
              '候鸟',
              '天台',
              '南风',
              '失眠',
              '灯塔',
              '盼望',
              '依靠',
              '远行',
              '回声',
              '勇气',
              '思念',
          ]
        : []),
];
export const fixture = {
    me: new URLSearchParams(location.search).get('view') === 'pl' ? '阿遥' : 'GM',
    players: ['阿遥', '小满'],
    cards: Object.fromEntries(
        ['阿遥', '小满', ...(art ? ['向导'] : [])].map((name) => [
            name,
            {
                心境表: moods.map((别名, i) => ({
                    别名,
                    区域: i < 12 ? 'pool' : 'growth',
                    面向: i % 2 ? '暗' : '亮',
                    原句:
                        [
                            '闭着眼睛也认得回家的路',
                            '门外的脚步停了',
                            '一直等着那封回信',
                            '校徽上还留着一道划痕',
                            '第一场雪落在窗沿',
                            '拾起海浪遗落的贝壳',
                            '听见潮水在耳边说话',
                            '候鸟也会迷路',
                            '天台上的风',
                            '南风吹过旧城',
                            '没有睡着的夜晚',
                            '灯塔照亮了礁石',
                        ][i] ?? 别名,
                })),
                ...(art
                    ? {
                          性别: name === '阿遥' ? '女' : name === '小满' ? '男' : '其他',
                          潮汐怪诞碎片: JSON.stringify(
                              ['玻璃里的我没有眨眼', '脚下是倒悬的海', '手表逆时针走动'].map(
                                  (description, i) => ({
                                      id: name + i,
                                      description: name + ' · ' + description,
                                      active: true,
                                  }),
                              ),
                          ),
                          ...Object.fromEntries(moods.map((m) => [m, 0])),
                          失眠: 2,
                          灯塔: 3,
                          勇气: 1,
                          思念: 1,
                      }
                    : {}),
                认路: 0,
                门外: 1,
                回信: 1,
                校徽: 1,
            },
        ]),
    ),
    npcs: ['向导'],
    speaker: '调查员',
    global: {} as Record<string, EIJson>,
    local: { 梦境深度: 4, 梦的指针: 0 } as Record<string, EIJson>,
};
