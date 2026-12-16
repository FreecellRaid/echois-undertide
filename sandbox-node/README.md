# 潮汐之下 · 沙盒节点

本目录包含共用的无头面板、简版和深海手记。首次接手可对照[开发交接文档](HANDOFF.md)查找功能实现、数据流和异常恢复步骤。

## 快速开始

使用 Node.js 22.12 以上和 pnpm。在 `sandbox-node/` 下执行以下命令，沿用用户默认的 pnpm store。

```sh
pnpm install --frozen-lockfile
pnpm run dev:abyss
```

简版用 `pnpm dev`。两版预览默认进入 DK，地址加 `?view=pl` 可试用 PL。开发环境缺少宿主 EI 时才加载[本地模拟器](dev/mock.ts)，样例角色在 [dev/fixture.ts](dev/fixture.ts) 中调整。每个标签页的模拟数据独立，刷新后重置。

## 运行环境与开发约束

[入口页面](index.html) 在回声岛房间的隔离 iframe 中运行，通过全局 `EI` 与房间通信。[src/main.ts](src/main.ts) 创建面板，[App.vue](src/App.vue) 注入共享状态并挂载 Vite 选定的布局。界面改动位置见[更换界面](#更换界面)。

- **接口依据**以仓库内的 [ei.d.ts](ei.d.ts) 为准。可对照[官方类型声明](https://echois.fun/doc/ei.d.ts)和[代码节点开发说明](https://echois.fun/doc/code-frame-ai-prompt.md)。
- **多人同步**时，每个客户端各运行一份代码。定时器或订阅回调自动写入共享数据前，必须用 `if (EI.me === 'GM')` 限定主持人执行，避免重复结算。EI 就绪后，`EI.isGM` 与该条件等价。
- **沙盒运行时**禁止主动发起网络请求或使用 `localStorage`。源码及 npm 依赖须能打包进单个 HTML，持久化数据通过 EI 读写。
- **素材**优先上传到回声岛素材库，用 `echois-文件名` 引用。站外图片或模型需要在网页上为对应作品版本申请「外链许可」。

## 构建与发布

`pnpm test` 运行面板和场景测试。`pnpm run verify` 依次检查格式、运行测试、构建并检查两版，不会发布。单独处理某一版时按下表选择命令。

| 版本                          | 构建并检查             | Vite 入口                | 单文件产物              | 构建并发布            |
| ----------------------------- | ---------------------- | ------------------------ | ----------------------- | --------------------- |
| [简版](echois.json)           | `pnpm run lint`        | `build/index.html`       | `dist/index.html`       | `pnpm run push`       |
| [深海手记](abyss/echois.json) | `pnpm run build:abyss` | `abyss/build/index.html` | `abyss/dist/index.html` | `pnpm run push:abyss` |

项目脚本会先检查类型，再由 Vite 将压缩后的 CSS 内联到入口 HTML，最后由官方 CLI 内联 JS 并检查产物。直接调用 CLI 会读取上次生成的入口。源码修改后请使用表中的项目脚本，避免发布旧构建。两版绑定独立，发布作品不会迁移已有沙盒的局部变量。

### 官方 CLI

以下命令默认针对当前目录的作品，均支持 `--json`。

| 命令                                   | 用途                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------ |
| `pnpm exec echois frame lint`          | 静态检查。按 EI001 等稳定规则编号定位问题，出现 error 级问题时退出码为 1 |
| `pnpm exec echois frame build`         | 将已生成的入口打包为 `dist/index.html`                                   |
| `pnpm exec echois frame push`          | 发布到作者本人的作品，新作品默认为私密                                   |
| `pnpm exec echois frame pull <作品ID>` | 将云端作品拉到当前目录                                                   |

### 模板与凭据

本工程基于 [echois-frame-template](https://github.com/FreecellRaid/echois-frame-template/tree/7ba4b54317cc7750b55719ca0a663689626547ff)。创建独立新作品时，在 GitHub 选择 **Use this template**，保留模板仓库的空白入口和无绑定配置。作品代码和 CLI 写回的绑定放在派生仓库中。维护现有作品时沿用各版的 `echois.json`。

复用当前用户环境中的 `ECHOIS_TOKEN`，仅用于回声岛作者接口。不要将令牌写入仓库、命令示例、日志或聊天。

## 面板用法

```js
const panel = await window.undertidePanel;
const card = await panel.character(); // PL 读取本机观看角色
panel.toggleMood(card.moods[0].alias);
panel.roll({ modifier: 1 });
```

PL 可登记自己的碎片。本人或 DK 可直接结算渗透。玩家需要沙盒操作权限。梦境深度和梦的指针对全桌展示，只有 DK 能手动修改。

沉底后经晾干变为湿格的心境（状态 3）可以风干，不能检定。只有状态 1 的潮汐池心境计入渗透和卡片的 `wet` 列表。晾干先将状态 1 和 3 变为 0，再将 2 变为 3。旧卡上限及指令升级见[规则脚本说明](../rulescript/README.md#沉底后的晾干规则)。

风干与检定共用一个按钮。未选时硬撑，首项潮湿时仅风干首项，首项干燥时仅检定选中的干燥心境。发出指令后保留未处理的选择。晾干仍为独立操作。

## 美术版「深海手记」

预览数据覆盖 12 格潮汐池、6 格成长圈和三条碎片。鼠标停在鱼上可暂停游动并查看原句。点击干燥心境加入检定，在右侧手记中点选可撤回。正常心境为实心鱼，普通湿格为轮廓加半透明填充，沉底和沉底后晾干的湿格仅显示轮廓。颜色只区分亮面和暗面。本人或 DK 查看潮汐池已有三个湿格的角色时会直接进入渗透场景。当前样例从普通海底开始。要在本地开发预览中测试渗透，可以在浏览器控制台执行 `await EI.st('阿遥', '认路=1,门外=1,回信=1')`。仅在本地模拟器中执行，刷新页面即可重置。

右侧手记可在「怪诞」和「检定」之间切换。本人和 DK 都能添加怪诞。DK 可点击任一条文字修改，点击关闭图标立即删除。添加按钮左侧可按角色逐条撤销删除，刷新后清空撤销记录。选中鱼或气泡自动切回检定。检定按钮左侧的太阳图标处理整池晾干。

金色鱼群沿横向 8 字游动，向右时从人物身前经过，向左时从身后经过。暗面为深金色，成长圈的潮湿心境使用双层波纹。气泡按心境文案散布在上方区域。光源固定在人物上方，鼠标或触摸的横向位置控制照射方向。支持方向传感器的触屏设备可以点「倾斜移光」，以启用时的姿态为基准。若宿主不允许读取方向数据，仍可用触摸控制。

外围面板跟随回声岛主题，海水颜色仍由梦境深度决定。怪诞碎片沿倒梯形海域的边缘生成分段裂缝，可自然延伸到鱼群、气泡和侧栏下方。提示统一显示在左下角。悬停、键盘聚焦或点选碎片时，裂缝与提示背景一起反色。

### 深海版设置

点击左上角「设置」，右侧手记切换为设置栏，中央显示普通海底预览。DK 和 PL 都可以调整本机游动速度和光照。退出设置后按当前角色恢复场景。

- DK 点击头像右上角的 × 将角色从展示名单移除，原卡和个人配置保留。最后一个头像下方的 ＋ 展开房间全部 PC 和 NPC，点击角色切换勾选状态。「仅 PC」让展示名单自动跟随房间 PC。
- DK 切换到 PC 时，右栏「可见角色」下拉框列出左侧展示名单。可以输入多个角色名，使用空格、逗号或顿号分隔，按回车添加。快捷项与角色在同一层列表里，均可按文字搜索。「默认」沿用原有全部 PC 或已授权的全览。「所有」与「仅 PC」动态跟随展示名单，手动选择时保留本人。NPC 只设置立绘。
- 设置按角色缓存，头像金点提示有改动。点击「返回」或「保存设置」直接合并保存。保存按钮左侧的重置图标撤回本次设置的全部改动。「恢复默认」只重置当前角色的立绘和本机画面，保留默认立绘链接、权限和名单。首次打开时 DK 自动补齐缺失变量。

- `portraits` 是原生表格，按角色展示名匹配。新增或改名的角色可以在表中手动添加、修改，也可以切换到该角色保存立绘。
- `defaultPortrait` 是单独的文本变量。优先使用角色图片，空白或加载失败时尝试默认图片，再按角色卡「性别」使用男、女或其他剪影。建议使用透明背景的站内素材，文件名格式为 `echois-文件名`。
- 缩放以 1 为原始比例，偏移按 1600 × 900 设计画布计算，向右和向下为正。游动速度和光照强度只在本机本次打开期间生效。

| actor | image           | scale | offsetX | offsetY |
| ----- | --------------- | ----: | ------: | ------: |
| 阿遥  | echois-阿遥.png |     1 |       0 |       0 |
| 小满  |                 |   1.1 |      -5 |      12 |

### 深海版渗透

底部显示潮汐池湿格数量。本人或 DK 查看达到三个湿格的角色时自动进入渗透。依次点击三条鱼，填写怪诞碎片并点击「沉入」。选中和输入的草稿只在当前页面内按角色保留，刷新会清空未提交内容。

提交时复查三格，沉底后批量保存一条角色碎片并推进梦的指针一步，最后发公告。旁观者只看普通场景。其他客户端根据角色卡湿格数自行更新，不会自动结算。

### 调整画面

编辑 [config.ts](src/ui/abyss/config.ts) 中对应的参数，运行 `pnpm run dev:abyss` 预览。场景中心为 (560, 450)，向右、向下为正。周期单位为秒。参数只影响美术版，随代码一起发布。渗透对话文本由 [labels.json](src/resources/labels.json) 提供。

| 效果               | 配置项                 | 示例                                                    |
| ------------------ | ---------------------- | ------------------------------------------------------- |
| 人物放大、下移     | `portraitConfig`       | `scale` 改为 1.1，`offsetY` 改为 15，仍叠加角色立绘配置 |
| 心境鱼大小一致     | `fishConfig`           | `scale` 改为 [0.8, 0.8]                                 |
| 环绕更扁、更慢     | `orbit`                | `radiusY` 改为 110，`period` 改为 150                   |
| 沉底鱼更靠近底部   | `bottomTrack`          | 增大 `centerY`，留出转弯半径、起伏幅度和鱼身的空间      |
| 减少装饰小鱼       | `minnowConfig`         | `countPerGroup` 改为 1，设为 0 可隐藏                   |
| 成长圈更宽         | `growthConfig`         | `rangeX` 改为 [125, 995]，`driftX` 改为 23              |
| 调整潮湿气泡第二圈 | `growthConfig.wetWave` | `amplitude` 控制振幅，`frequency` 控制波峰数量          |
| 收窄海域、加深海色 | `waterConfig`          | `taper` 改为 130，`falloff` 改为 1.8                    |
| 调整裂痕           | `crackConfig`          | `sideExtension` 改为 30，`scale` 改为 1.2               |
| 扩大照射角度       | `lightConfig`          | `maxTilt` 改为 55，`sourceOffsetX` 保持 0               |
| 渗透对话位置       | `dreamConfig`          | `offsetY` 调整纵向位置，`fontSize` 调整字号             |

## 更换界面

`vite.config.mjs` 通过 `@layout` 选择 [简版](src/ui/card/CardLayout.vue) 或 [深海版](src/ui/abyss/AbyssLayout.vue)。根组件挂载时创建一次 [共享视图](src/composables/panel.ts)，两版通过 `usePanelView()` 访问角色、检定、碎片和渗透草稿。检定选择在本地更新，平台数据变化由 [订阅模块](src/platform/subscriptions.ts) 通知会话刷新。组件入口见[交接文档](HANDOFF.md)。

## 房间配置

DK 打开面板时仅补缺失变量，PL 不执行初始化。沙盒自管的字段已切换到英文。旧键不会被删除或自动迁移。**在旧房间启用前，先检查角色范围与授权**，缺少 `actorScope` 时默认展示全部 PC。规则指令和角色卡的字段保持原名，映射见 [fields.json](src/resources/fields.json)。

| 存储位置 | 旧名         | 当前键            | 内容                                    |
| -------- | ------------ | ----------------- | --------------------------------------- |
| 沙盒     | 梦境深度     | `dreamDepth`      | 默认 4                                  |
| 沙盒     | 梦的指针     | `dreamPointer`    | 默认 0                                  |
| 沙盒     | 潮汐角色范围 | `actorScope`      | 空字符串或含 room、viewers 的 JSON 文本 |
| 沙盒     | 潮汐全览角色 | `overviewActors`  | 全览授权的角色名列表                    |
| 沙盒     | 潮汐角色立绘 | `portraits`       | 原生表格，列名见深海版设置              |
| 沙盒     | 潮汐默认立绘 | `defaultPortrait` | 文本                                    |
| 角色     | 怪诞碎片     | `fragments`       | 原生单列表格，描述列为 `description`    |

本人、DK 和渗透结算共用 `角色.角色名.fragments`，首次添加时创建，例如 `[{"description":"倒流的雨"}]`。同一房间的两版可读取同一角色的碎片。进度和权限分别保存在各自沙盒。

角色范围支持默认、所有、仅 PC 和自选。DK 先配置房间头像栏，再选择 PC 调整其可见范围。所有和仅 PC 会跟随展示名单动态变化。美术版自选时锁定本人，简版自选保留明确勾选的名单。

## 接口

- `visibleActors()` 和 `overview()` 返回可查看角色名单和卡片快照。DK 和获授权的观看角色可查全桌玩家角色。普通 PL 默认可以查看头像栏内的所有 PC 卡；碎片仍按角色隔离。DK 调用 `grantView(name, true/false)` 授予或撤回全览。授权按平台展示名匹配，改名后 DK 应更新名单。全览只授予面板查看权。EI 是客户端接口，这层过滤不构成服务端数据保密。
- `character(name?)` 返回心境、碎片、潮汐池湿格别名及 infiltrationDue。`watchCharacter(name)` 切换实时关注的卡；每次只订阅一张，避免多人房间触及 32 路上限。`onChange(fn)` 通知界面重新读快照，返回取消函数。房间总览可随时主动刷新。关闭节点时调用 `dispose()`。
- PL 自动跟随观看者，DK 用 `selectTarget(name)` 选定代骰角色。两者都可用 `toggleMood(alias)`、`selection`、`roll({modifier, extraWet})`、`wind(alias)` 和 `dry()`。界面用 `await panel.autoDry()` 单击晾干，先执行 `.dry wet`，再执行 `.dry sunk`，跳过空阶段。按属性回写自动续批，超时或切换角色时停止。底层单次接口 `dry()` 和 `dry(true)` 仍分别发送 `.dry` 和 `.dry sunk`。掷骰和湿格由聊天指令裁定，面板只发指令。
- `room()` 读取全桌进度。`setRoom(key, value)` 手动填写单项，`advancePointer(delta)` 接受正负步数。字段使用 `dreamDepth` 和 `dreamPointer`。已在渗透结算中推进的步数无需再次应用。
- 本人或 DK 调用 `settleInfiltration(name, [a,b,c], description)`，仅接受三个不同的潮汐池普通湿格。不同角色可以各自填写。没有跨客户端锁，同时结算可能覆盖指针增量或重复提交。
- 沉底后批量写入失败时，在当前页面调用 `retryInfiltration(name)` 补记。刷新会丢失本地补记信息，届时手动核对角色属性、碎片、聊天和指针。
- `setMoods(name, aliases, state)` 手动修改心境（正常 0、湿格 1、沉底 2、不计入渗透的潮汐池湿格 3）。DK 可改玩家角色，PL 可改自己的心境。别名受平台指令解析限制，特殊别名可在角色卡手动调整。
- 本人或 DK 用 `saveFragment(name, {description})` 新增。DK 用 `saveFragment(name, {index, original, description})` 修改，`removeFragment(name, {index, description})` 删除，`undoDelete(name)` 撤销。index 是快照内从 0 开始的行号，original 是修改前的描述。允许同名碎片。

运行 `pnpm test` 检查模拟 EI 流程。真实多人权限、消息解析和 EI.st 的属性同步时序需要在房间中联调。
