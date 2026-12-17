# 潮汐之下 · 沙盒节点

本目录包含共用的无头面板、简版和深海手记。两版共用面板逻辑，各自绑定独立作品。

## 快速开始

使用 Node.js 22.12 以上和 pnpm。在 `sandbox-node/` 下执行以下命令，沿用用户默认的 pnpm store。

```sh
pnpm install --frozen-lockfile
pnpm run dev:abyss
```

简版用 `pnpm dev`。两版预览默认进入 DK，地址加 `?view=pl` 可试用 PL。开发环境缺少宿主 EI 时才加载[本地模拟器](dev/mock.ts)，样例角色在 [dev/fixture.ts](dev/fixture.ts) 中调整。每个标签页的模拟数据独立，刷新后重置。

## 运行环境与开发约束

[入口页面](index.html) 在回声岛房间的隔离 iframe 中运行，通过全局 `EI` 与房间通信。[src/main.ts](src/main.ts) 创建面板，[App.vue](src/App.vue) 注入共享状态并挂载 Vite 选定的布局。界面改动位置见[源码导航](#源码导航)。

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

### 作品与凭据

维护现有作品时沿用各版的 `echois.json`。发布后核对作品、revision 和绑定文件差异。复用当前用户环境中的 `ECHOIS_TOKEN`，仅用于回声岛作者接口。不要将令牌写入仓库、命令示例、日志或聊天。

## 面板用法

```js
const panel = await window.undertidePanel;
const card = await panel.character(); // PL 读取本机观看角色
panel.toggleMood(card.moods[0].alias);
panel.roll({ modifier: 1 });
```

PL 可登记自己的碎片。本人或 DK 可直接结算渗透。玩家需要沙盒操作权限。梦境深度和梦的指针对全桌展示，只有 DK 能手动修改。

心境的 `wet` 列表仅含潮汐池状态 1 的别名。旧卡上限及指令升级见[规则脚本说明](../rulescript/README.md#沉底后的晾干规则)。

风干与检定共用一个按钮。未选时硬撑，首项潮湿时仅风干首项，首项干燥时仅检定选中的干燥心境。发出指令后保留未处理的选择。晾干仍为独立操作。

### 简版设置角色范围

1. DK 点击头像栏的「设置」，在「调整范围」中选择「房间头像栏」。默认自动包含全部 PC。要显示 NPC，选择「自选角色」，勾选需要展示的角色并保存。
2. 重新打开设置，在「调整范围」中选择某位 PC 可查看的角色。点击「所有」「仅 PC」或「仅自己」后，可以继续逐个勾选或取消。点击「保存」提交当前名单。
3. 要让该 PC 重新跟随头像栏内的全部 PC，将「显示范围」改回「默认」并保存。清空勾选会保存空名单。

两版的默认行为和示例见[角色可见范围](#角色可见范围)。

## 美术版「深海手记」

预览数据覆盖 12 格潮汐池、6 格成长圈和三条碎片。鼠标停在鱼上可暂停游动并查看原句。点击干燥心境加入检定，在右侧手记中点选可撤回。正常心境为实心鱼，普通湿格为轮廓加半透明填充，沉底和沉底后晾干的湿格仅显示轮廓。颜色只区分亮面和暗面。当前样例从普通海底开始。要在本地开发预览中测试渗透，可以在浏览器控制台执行 `await EI.st('阿遥', '认路=1,门外=1,回信=1')`。仅在本地模拟器中执行，刷新页面即可重置。

右侧手记可在「怪诞」和「检定」之间切换。本人和 DK 都能添加怪诞。DK 可点击任一条文字修改，点击关闭图标立即删除。添加按钮左侧可按角色逐条撤销删除，刷新后清空撤销记录。选中鱼或气泡自动切回检定。检定按钮左侧的太阳图标处理整池晾干。

金色鱼群沿横向 8 字游动，向右时从人物身前经过，向左时从身后经过。暗面为深金色，成长圈的潮湿心境使用双层波纹。气泡按心境文案散布在上方区域。光源固定在人物上方，鼠标或触摸的横向位置控制照射方向。支持方向传感器的触屏设备可以点「倾斜移光」，以启用时的姿态为基准。若宿主不允许读取方向数据，仍可用触摸控制。

外围面板跟随回声岛主题，海水颜色仍由梦境深度决定。怪诞碎片沿倒梯形海域的边缘生成分段裂缝，可自然延伸到鱼群、气泡和侧栏下方。提示统一显示在左下角。悬停、键盘聚焦或点选碎片时，裂缝与提示背景一起反色。

### 深海版设置

点击左上角「设置」，右侧手记切换为设置栏，中央显示普通海底预览。DK 和 PL 都可以调整本机游动速度和光照。退出设置后按当前角色恢复场景。

- DK 点击头像右上角的 × 将角色从展示名单移除，原卡和个人配置保留。最后一个头像下方的 ＋ 展开房间全部 PC 和 NPC，点击角色切换勾选状态。「仅 PC」选中当前 PC，「自动包含全部 PC」才跟随房间 PC 变化。
- DK 切换到 PC 时，右栏「可见角色」下拉框列出左侧展示名单。可以输入多个角色名，使用空格、逗号或顿号分隔，按回车添加。快捷项与角色在同一层列表里，均可按文字搜索。「默认」跟随展示名单中的 PC。「所有」「仅 PC」「仅自己」批量选中当前角色，可继续逐人调整，手动选择时保留本人。NPC 只设置立绘。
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

## 源码导航

`vite.config.mjs` 通过 `@layout` 选择 [简版](src/ui/card/CardLayout.vue) 或 [深海版](src/ui/abyss/AbyssLayout.vue)。根组件挂载时创建一次 [共享视图](src/composables/panel.ts)，两版通过 `usePanelView()` 访问角色、检定、碎片和渗透草稿。检定选择在本地更新，平台数据变化由 [订阅模块](src/platform/subscriptions.ts) 通知会话刷新。

| 改动目标 | 文件 |
| --- | --- |
| 入口、操作权限和选择列表 | [panel.ts](src/panel.ts) 组装两版共用的无头面板 |
| 平台 I/O | [platform](src/platform/) 中 storage 处理房间字段和心境表，settings 管理设置与立绘，subscriptions 管理订阅，commands 负责聊天、属性和晾干指令 |
| 数据模型 | [models.ts](src/types/models.ts) 定义角色快照、心境、碎片、权限与立绘 |
| 规则和操作 | [domain](src/domain/) 下 character、scope、mood、infiltration、fragments、progress 分别负责角色读取、权限、检定、渗透、碎片和进度 |
| 会话与表单 | [composables](src/composables/) 中 useSession 管切角和刷新，useCheck 管本地选择，useInfiltration 管按角色隔离的草稿，useFragments 管编辑动作，useSettings 和 usePortraits 管预览和保存 |
| 文案与宿主协议 | [resources](src/resources/) 中 labels.json 是界面文案，messages.json 是操作反馈，fields.json 是平台和角色卡约定。修改文案时保留协议值 |
| 深海版共享交互 | [shared](src/ui/shared/) 封装 Reka UI。ActorPicker 用 Combobox 选择房间角色和可见角色，AnchoredPopover 定位添加浮层，PanelTabs 切换怪诞与检定 |
| 头像与渗透标记 | [roster](src/ui/abyss/roster/) 中 ActorList、ActorAvatar、ActorAdd 与 useInfiltrationFlags |
| 手记与设置 | [journal](src/ui/abyss/journal/) 下的 Check、Fragments、Progress，以及 [settings](src/ui/abyss/settings/) 下的 SettingsPanel、PortraitSettings。共用 JournalHeader 和 [ActionBar](src/ui/abyss/components/ActionBar.vue) |
| 画面和动画 | [config.ts](src/ui/abyss/config.ts) 配置参数。[scene](src/ui/abyss/scene/) 中 SeaStage 组合立绘、裂痕、气泡和鱼群，useOcean 管帧循环，geometry 管几何，ocean 负责绘制，useLight 处理输入 |
| 渗透与底部进度 | [infiltration](src/ui/abyss/infiltration/) 中 DreamStage 和 TideMeter |

## 房间配置

DK 打开面板时仅补缺失变量，PL 不执行初始化。规则指令和角色卡的字段保持原名，映射见 [fields.json](src/resources/fields.json)。

| 存储位置 | 变量 | 用途 |
| --- | --- | --- |
| 沙盒 | `dreamDepth` | 梦境深度，默认 4 |
| 沙盒 | `dreamPointer` | 梦的指针，默认 0 |
| 沙盒 | `actorScope` | 头像栏与个人可见名单，初始值为 `{"room":null,"viewers":{}}` |
| 沙盒 | `portraits` | 角色立绘表，列名见深海版设置 |
| 沙盒 | `defaultPortrait` | 默认立绘链接 |
| 角色 | `fragments` | 怪诞碎片表，描述列为 `description` |

本人、DK 和渗透结算共用 `角色.角色名.fragments`，首次添加时创建，例如 `[{"description":"倒流的雨"}]`。同一房间的两版可读取同一角色的碎片。进度和权限分别保存在各自沙盒。

### 角色可见范围

**心境和怪诞碎片共用查看权限。** PL 查看他人角色时只能阅读，不能替对方写入碎片、代骰或结算渗透。简版与深海手记各自保存一份 `actorScope`，在一版修改不会同步到另一版。

DK 先选房间头像栏，再为观看者指定名单。假设阿遥和小满是 PC，向导是 NPC，房间配置如下。

```json
{
  "room": ["阿遥", "小满", "向导"],
  "viewers": { "阿遥": ["阿遥", "向导"] }
}
```

| 观看者 | 能看到的角色 | 原因 |
| --- | --- | --- |
| DK | 阿遥、小满、向导 | 头像栏中的全部角色 |
| 阿遥 | 阿遥、向导 | 使用个人名单 |
| 小满 | 阿遥、小满 | 没有个人名单，默认查看头像栏中的全部 PC |

- **自动和默认**　`room: null` 表示头像栏自动包含房间里的全部 PC。删除 `viewers` 中某人的条目会让该人恢复默认。空数组 `[]` 表示不显示任何角色。
- **快捷选择**　「所有」「仅 PC」「仅自己」只勾选当前候选人，保存后只记录角色名。以后新增的角色不会自动加入这份名单。深海手记自选时锁定本人，简版按实际勾选保存。
- **移除与恢复**　个人名单只在头像栏内生效。上例中，移除向导后阿遥只能看自己。若保留个人名单，再把向导加回头像栏，阿遥就能重新看到向导。要持续撤销授权，请从个人名单中取消勾选并保存。

`actorScope` 只接受原生对象。`room` 为 `null` 或角色名数组，`viewers` 为按观看角色名索引的对象，值为角色名数组。若面板提示「角色可见范围格式有误」，请在沙盒变量中检查字段类型。空字符串、序列化的 JSON 文本和数组形式的 `viewers` 均无法加载，也不会自动转换。

## 接口

- `visibleActors()` 和 `overview()` 返回可查看角色名单和卡片快照。DK 用 `setScope(viewer, names)` 保存名单，观看者传 `null` 表示设置头像栏，名单传 `null` 表示恢复默认。角色改名后 DK 应更新名单。EI 是客户端接口，这层过滤不构成服务端数据保密。
- `character(name?)` 返回心境、碎片、潮汐池湿格别名及 infiltrationDue。`watchCharacter(name)` 切换实时关注的卡；每次只订阅一张，避免多人房间触及 32 路上限。`onChange(fn)` 通知界面重新读快照，返回取消函数。房间总览可随时主动刷新。关闭节点时调用 `dispose()`。
- PL 自动跟随观看者，DK 用 `selectTarget(name)` 选定代骰角色。两者都可用 `toggleMood(alias)`、`selection`、`roll({modifier, extraWet})`、`wind(alias)` 和 `dry()`。界面用 `await panel.autoDry()` 单击晾干，先执行 `.dry wet`，再执行 `.dry sunk`，跳过空阶段。按属性回写自动续批，超时或切换角色时停止。底层单次接口 `dry()` 和 `dry(true)` 仍分别发送 `.dry` 和 `.dry sunk`。掷骰和湿格由聊天指令裁定，面板只发指令。
- DK 用 `room()` 读取全桌进度，两版面板均通过 `progress()` 显示进度。`setRoom(key, value)` 手动填写单项，`advancePointer(delta)` 接受正负步数。字段使用 `dreamDepth` 和 `dreamPointer`。已在渗透结算中推进的步数无需再次应用。
- 本人或 DK 调用 `settleInfiltration(name, [a,b,c], description)`，仅接受三个不同的潮汐池普通湿格。不同角色可以各自填写。没有跨客户端锁，同时结算可能覆盖指针增量或重复提交。
- 沉底后批量写入失败时，在当前页面调用 `retryInfiltration(name)` 补记。刷新会丢失本地补记信息，届时手动核对角色属性、碎片、聊天和指针。
- `setMoods(name, aliases, state)` 手动修改心境（正常 0、湿格 1、沉底 2、不计入渗透的潮汐池湿格 3）。DK 可改玩家角色，PL 可改自己的心境。别名受平台指令解析限制，特殊别名可在角色卡手动调整。
- 本人或 DK 用 `saveFragment(name, {description})` 新增。DK 用 `saveFragment(name, {index, original, description})` 修改，`removeFragment(name, {index, description})` 删除，`undoDelete(name)` 撤销。index 是快照内从 0 开始的行号，original 是修改前的描述。允许同名碎片。

## 联调与异常恢复

- 角色加载停滞时，先检查头像范围和具体字段。房间没有 PC 也可能已选 NPC，不要默认开放全部角色。PL 切换头像只改变查看对象，操作身份以 `EI.me` 为准。
- [storage.ts](src/platform/storage.ts) 将未知变量和 `??` 视为缺值，保留 0。角色字段缺失时尝试单字段 `EI.parse`。其他 JSON 解析错误应保留，防止把损坏的记录当作空表覆盖。
- 心境表支持数组和 JSON 数组。`[object Object]` 串按对象数逐行读，无法获知行数时从第 1 行探测至空行，最多 18 行。扩容时同时检查订阅上限。其他角色的头像扫描只刷新提示。
- 晾干超时先核对聊天和属性。进入沉底阶段后只用 `.dry sunk` 续跑。渗透时 `EI.st` 先沉底，`EI.assign` 再批量写碎片和指针。补记前核对三格、碎片行号、描述和指针。`EI.msg` 没有送达回执，缺公告时不要直接重新结算。

## 房间验收

本地模拟页相互独立，无法验证多人同步。真实房间验收会产生聊天记录或修改角色数据。使用测试角色，先记录初始状态，依次核对以下行为。

- 缩放深海版画布，检查添加浮层贴近加号、可见角色菜单与输入栏等宽。两处都要验证方向键选择、回车确认、一次输入多个名字和 Esc 关闭。切换怪诞与检定应保留未提交的碎片文本，点选心境应回到检定。
- DK 从渗透场景进入设置，验证左侧增删、右侧下拉快捷项与角色名单、切角保留立绘草稿、返回自动保存、撤回修改和恢复默认。NPC 不显示可见范围。PL 调整本机画面时不写房间变量。
- 两版分别使用[示例名单](#角色可见范围)核对 DK、阿遥和小满的视图。让阿遥查看向导的心境和碎片，确认无法代骰、编辑或结算。DK 从阿遥的个人名单中移除向导并保存，确认阿遥的页面不再显示向导及其碎片。
- 为阿遥点「所有」并保存，再将一名新 PC 加入头像栏。确认阿遥仍只看到原名单，小满能看到新 PC。把阿遥改回「默认」并保存，重新打开后两人的可见范围应一致。
- 普通场景混选干湿心境，核对首项动作、保留项和发言身份。
- 核对三条指令已更新，潮汐池属性上限为 3。三格沉底后晾干应全部变为湿格，进度为 0/3（无其他湿格时）。刷新后仍可风干，恢复正常并再次检定后重新计数。
- 第三个潮汐池湿格触发反色头像和渗透，成长圈湿格不计入。
- 深海版在未授予 `allow-forms` 的沙盒 iframe 内分别用 DK、PL 点击「添加怪诞」。空白时提示填写细节，输入后点击或回车均应只新增一条并清空输入。
- 深海版从普通场景新增第三个湿格，渗透未结算时切到未触发的角色，确认右侧手记恢复、能在怪诞与检定间切换。检查点击怪诞文字原位编辑、关闭图标直接删除、撤销恢复和添加怪诞。来回切换两次复查。
- 无需 DK 在线时 PL 可独立提交。另测 DK 提交，核对每次只发一次公告、三个心境沉底、一条碎片、指针加一。刷新后检查持久化。
- 简版的本人和 DK 均能直接结算渗透。两版使用各自的沙盒进度，角色变量可能共享。
