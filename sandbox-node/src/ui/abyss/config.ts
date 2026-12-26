import labels from "../../resources/labels.json" with { type: "json" };
// 深海手记 · 美术参数。只在构建时读取，不写入 EI。修改后保存并刷新预览。
// 以 1600 × 900 为基准，画面增高时场景中心跟随中线，沉底轨迹跟随底边。
// 默认单位为设计像素，右、下为正。时间单位为秒，周期越大越慢，须大于 0。
// [最小值, 最大值] 表示随机范围，两端填同一个数即可固定。

export const sceneLeft = 70; // 场景左端在整页中的横坐标，人物、鱼群和进度条一起移动

export const portraitConfig = {
    scale: 1, // 原始框 265 × 375，与角色立绘表中的缩放相乘
    offsetX: 0, // 与角色立绘表中的偏移相加
    offsetY: 0,
    silhouetteColor: "#0d222b",
    floatDuration: 8,
    floatRange: [-9, 13], // 运动的两个端点
    rotation: [-6, 5], // 角度制
};

export const fishConfig = {
    scale: [0.8, 0.9], // 基础图形 146 × 80，沉底鱼也使用这个范围
    fontSize: 20, // 随鱼一起缩放
    lightColor: "#ffe399",
    darkColor: "#d5a34e",
    wetOpacity: 0.4, // 0 到 1，仅作用于鱼身和鱼尾的填充
    bob: 4,
};

export const orbit = {
    centerX: 560,
    centerY: 454,
    radiusX: 438, // 左右最远处离中心的距离
    radiusY: 120, // 8 字两翼的高度。交叉区的曲线会随之等比变化
    period: 120, // 本机「游动速度」为 1 时的一整圈
};

export const bottomTrack = {
    centerX: 560,
    centerY: 754,
    straightLength: 808, // 总宽 = 直线长度 + 2 × 转弯半径
    turnRadius: 40, // 必须大于 0。两条泳道的间距为直径
    bob: 9,
    period: 76, // 左右往返一次
};

export const minnowConfig = {
    countPerGroup: [2, 6], // 每个间隔的小鱼条数范围（含两端），[0, 0] 隐藏
    scale: [0.55, 1.09],
    spreadY: 49,
    color: "#f5ce79",
};

export const growthConfig = {
    rangeX: [160, 960], // 气泡中心的随机范围
    rangeY: [72, 220],
    spacing: 143, // 优先保持的中心间距，区域拥挤时自动取最空的位置
    size: [90, 130], // 波纹 SVG 外框的边长，文字独立
    fontSize: 18,
    color: "#fff2c8",
    driftX: 17,
    driftY: 12,
    driftPeriod: [12, 21],
    // 振幅按 100 × 100 的波纹图计算。波数为正整数，潮湿时叠加反转的第二圈。
    mainWave: { amplitude: 2.4, frequency: 5, period: 21, strokeWidth: 1.6 },
    wetWave: { amplitude: 4.4, frequency: 8, period: 15, strokeWidth: 1.2 },
};

export const crackConfig = {
    scale: 1,
    length: [120, 205], // 从场景边缘向内延伸的主裂缝
    segments: [5, 10],
    width: [9, 23],
    branchChance: 0.38,
    maxAngle: 41, // 从边缘法线向两侧偏转的角度
    edgeInset: [-34, 12], // 负值表示起点在画面外
    sideExtension: 18, // 从渐变开始处再向侧栏延伸的距离
    spacing: 235,
};

export const waterConfig = {
    paper: "#efece1", // 同时用于两侧留白与碎片裂痕
    darkPaper: "#171e23", // 仅外围、裂痕和提示跟随宿主主题
    surface: [129, 174, 176], // RGB 三通道，取值 0 到 255。实际颜色还受梦的指针、噪点和光照影响
    deep: [4, 15, 32],
    falloff: 1.48, // 越大则越靠近水面就开始变暗
    grain: 0.074,
    taper: 0, // 右侧底边相对顶边的收窄量，0 表示垂直
    marginRight: 224,
    fadeRight: 202,
    rippleCount: 580,
    dustCount: 220,
};

export const lightConfig = {
    intensity: 1, // 与本机光照强度相乘，0 关闭光束
    beamCount: 20,
    sourceColor: "#fff4bc",
    sourceOffsetX: -20, // 相对人物横向中心，鼠标不会改变光源位置
    sourceY: -200, // 相对海域顶部
    maxTilt: 4, // 指针移到左右边缘时的最大偏角（度）
    sensorTilt: 60, // 保留「倾斜移光」的控制范围
    spread: 40, // 各束光在主方向两侧散开的半角
    response: 3, // 越大越快
};

export const dreamConfig = {
    fontSize: 34,
    offsetY: -34,
    dispersion: 2.4,
    blur: 3,
    period: 5,
    lines: [labels.intro, labels.more, labels.lastOne, labels.question],
    completion: labels.closure,
};
