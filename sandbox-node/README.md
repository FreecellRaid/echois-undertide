# 潮汐之下无头面板

本目录直接使用 [echois-frame-template](https://github.com/FreecellRaid/echois-frame-template/tree/7ba4b54317cc7750b55719ca0a663689626547ff) 作为作品工程。从本目录运行 `pnpm install --frozen-lockfile` 安装依赖，`pnpm dev` 使用本地 EI 模拟器，`pnpm run lint` 执行类型检查、Vite 构建和官方 frame build/lint，产物为 dist/index.html。src/main.ts 创建无头面板后再挂载角色卡风格的 App.vue。房间界面可在该 Vue 组件中取得同一实例。

```js
const panel = await window.undertidePanel;
const card = await panel.character(); // PL 读取本机观看角色
panel.toggleMood(card.moods[0].别名);
panel.roll({ modifier: 1 });
```

开发预览默认进入 DK，地址加 `?view=pl` 可试用 PL。PL 可登记自己的碎片，选择三个潮汐池湿格提请渗透。DK 点击左侧该玩家的头像切换角色即可确认。深度和指针对全桌展示，由 DK 修改。玩家需要具备沙盒操作权限才能同步写入。

## 美术版「深海手记」

在本目录运行 `pnpm run dev:abyss`。默认模拟 DK，地址加 `?view=pl` 可模拟 PL。预览数据覆盖 12 格潮汐池、6 格成长圈和三条碎片。鼠标停在鱼上可暂停游动并查看原句。点击干燥心境加入检定，在右侧手记中点选可撤回。潮湿心境仅显示轮廓，达到渗透条件后可以点选三个湿格，再打开「渗透」确认。点击裂痕固定显示碎片，点击空白处收起。

金色鱼群沿横向 8 字游动，向右时从人物身前经过，向左时从身后经过。暗面为深金色，成长圈的潮湿心境使用双层波纹。鼠标或触摸的横向位置影响水下光照。支持方向传感器的触屏设备可以点「倾斜移光」，以启用时的姿态为基准。若宿主不允许读取方向数据，仍可用触摸控制。

DK 在左上角「立绘」预览并保存，也可以直接编辑当前沙盒变量。首次打开时 DK 自动补齐缺失变量。

- `潮汐角色立绘` 是原生表格，按角色展示名匹配。新增或改名的角色可以在表中手动添加、修改，也可以切换到该角色保存立绘。
- `潮汐默认立绘` 是单独的文本变量。优先使用角色图片，空白或加载失败时尝试默认图片，再按角色卡「性别」使用男、女或其他剪影。建议使用透明背景的站内素材，文件名格式为 `echois-文件名`。
- 缩放以 1 为原始比例，偏移按 1600 × 900 设计画布计算，向右和向下为正。游动速度和光照强度只在本机本次打开期间生效。

| 角色 | 图片 | 缩放 | 横向偏移 | 纵向偏移 |
| --- | --- | ---: | ---: | ---: |
| 阿遥 | echois-阿遥.png | 1 | 0 | 0 |
| 小满 | | 1.1 | -5 | 12 |

`pnpm run build:abyss` 构建并检查美术版，得到 `abyss/dist/index.html`。简版继续使用 `pnpm run lint` 和 `dist/index.html`。两版复用面板逻辑，各自有独立的作品配置。仅在需要发布美术版时使用 `pnpm run push:abyss`。发布作品不会迁移已有沙盒的局部变量。运行 `node --test test/*.test.mjs` 检查面板和场景逻辑。

## 更换界面

在 `src/ui/index.js` 导出房间自己的布局组件即可。现有横向界面和样式位于 `src/ui/card/`。布局及子组件在 setup 中调用 `usePanelView()` 取得同一份响应式状态、表单草稿和操作方法，例如 `selectActor(name)`、`toggleMood(alias)` 和 `roll()`。根组件统一管理订阅生命周期。

## 房间配置

DK 打开面板时会检查当前沙盒的局部变量，并批量写入缺项；已有值保留。PL 端仅读取。新建的「潮汐角色范围」初值为空，使用自动 PC 名单。DK 在左上角「设置」中调整房间头像栏，或选择一位 PC 调整其可查看的角色。自动模式跟随 PC 名单；自选模式保存勾选的展示名。NPC 需要先加入房间头像栏，再授权给指定 PC。实际可见范围受平台提供的角色名单限制。

新沙盒默认梦境深度 4、梦的指针 0。进度、授权与渗透流程保存在当前沙盒。DK 登记及渗透产生的碎片存入角色变量「潮汐怪诞碎片」，PL 自记的碎片存入「潮汐玩家碎片」。同一房间的不同沙盒可读取同一角色的记录。角色变量缺失时读取本沙盒旧记录，首次写入对应列表时一并带入。只有心境状态写入角色卡属性。

## 接口

- `visibleActors()` 和 `overview()` 返回可查看角色名单和卡片快照。DK 和获授权的观看角色可查全桌玩家角色。普通 PL 默认可以查看头像栏内的所有 PC 卡；碎片仍按角色隔离。DK 调用 `grantView(name, true/false)` 授予或撤回全览。授权按平台展示名匹配，改名后 DK 应更新名单。全览只授予面板查看权。EI 是客户端接口，这层过滤不构成服务端数据保密。
- `character(name?)` 返回心境、碎片、潮汐池湿格别名及 infiltrationDue。`watchCharacter(name)` 切换实时关注的卡；每次只订阅一张，避免多人房间触及 32 路上限。`onChange(fn)` 通知界面重新读快照，返回取消函数。房间总览可随时主动刷新。关闭节点时调用 `dispose()`。
- PL 自动跟随观看者，DK 用 `selectTarget(name)` 选定代骰角色。两者都可用 `toggleMood(alias)`、`selection`、`roll({modifier, extraWet})`、`wind(alias)` 和 `dry()`。收到续跑提示时用 `dry(true)` 发送 .dry sunk。掷骰和湿格由聊天指令裁定，面板只发指令。
- `room()` 读取全桌进度。`setRoom(key, value)` 手动填写单项，`advancePointer(delta)` 接受正负步数。`pointerSuggestion(reason)` 为检定大失败、拒绝判定、渗透、狂想大失败给出步数和可选节拍建议，由 DK 确认使用。已在渗透结算中推进的步数无需再次应用。
- 三个潮汐池湿格触发渗透提示。多人同时触发时 DK 决定顺序，调用 `beginInfiltration(name, [a,b,c])` 取得事件 ID。桌上叙事结束后调用 `finishInfiltration(id, {description, pointerDelta: 1})`，三格沉底，叙述作为一份碎片记入该角色，指针按 DK 选择调整。传 0 可以只结算心境和碎片。
- `infiltration()` 读取当前可见的事件。平台限流或断线时重新读取事件，待额度恢复后用同一 ID 继续；进入“结算中”后重试沿用已确认的碎片描述和步数。DK 用 `cancelInfiltration(id)` 结束当前流程；若已部分写入，可用手动接口调整已沉底心境或碎片。每个房间由一个 DK 面板负责结算，避免两个 DK 窗口同时确认。
- `setMoods(name, aliases, state)` 手动修改心境（正常 0、湿格 1、沉底 2）。DK 可改玩家角色，PL 可改自己的心境。别名受平台指令解析限制，特殊别名可在角色卡手动调整。
- DK 用 `saveFragment(name, {description, source, active})` 添加碎片并取得 ID。再次传入同一 id 可编辑描述、来源或有效状态。`removeFragment(name,id)` 删除。不同角色可持有同名碎片。

运行 `node --test sandbox-node/test/panel.test.mjs` 检查模拟 EI 流程。真实多人权限、消息解析和 EI.st 的属性同步时序需要在房间中联调。
