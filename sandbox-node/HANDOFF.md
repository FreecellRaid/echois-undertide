# 潮汐之下沙盒节点 · 开发交接

2026-12-14 整理。主界面是深海手记，简版保留独立入口和作品绑定。两版使用同一套面板逻辑。这次只整理本地工程，没有发布新版本。

## 接手后的第一次运行

从仓库根目录进入 `sandbox-node`。使用 Node.js 22.12 以上和用户默认的 pnpm store。

```sh
cd sandbox-node
pnpm install --frozen-lockfile
pnpm run verify
pnpm run dev:abyss
```

打开 Vite 打印的地址，默认是 DK。地址加 `?view=pl` 切换为 PL。简版用 `pnpm dev`。开发样例一开始就有三个潮汐池湿格，深海版直接进入渗透是预期行为。用 DK 点击三条鱼，输入碎片并点「沉入」，就能看到普通海底。刷新会重置模拟数据。

两版使用独立的 Vite 预构建缓存。可在两个终端分别运行 `pnpm run dev --port 5173` 和 `pnpm run dev:abyss --port 5174`。每个预览页的模拟数据相互独立。开启两个本地标签页无法验证跨客户端同步。开发时仅在宿主没有提供 EI 的情况下安装 [mock](dev/mock.ts)，样例角色来自 [fixture](dev/fixture.ts)。正式构建使用回声岛提供的 EI 和 Vue。

## 按改动目标找文件

| 目标                                 | 从这里开始                                                                                                                                             |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 增加面板能力、调整观看者权限或订阅   | [panel.mjs](src/panel.mjs) 的 createPanel。两个界面与测试共用这个入口                                                                                  |
| 角色变量路径、兼容旧数据、读取心境表 | [core/storage.mjs](src/core/storage.mjs)                                                                                                               |
| 检定、风干、晾干、碎片公告和属性写入 | [core/commands.mjs](src/core/commands.mjs)。选中顺序和动作判断在 panel.mjs 的 moodAction                                                               |
| 渗透结算、失败补记                 | [core/infiltration.mjs](src/core/infiltration.mjs)                                                                                                     |
| Vue 状态、刷新、切角、操作回调       | [panelView.js](src/panelView.js)。组件通过 usePanelView() 取共享实例                                                                                   |
| 更换整套布局                         | [vite.config.mjs](vite.config.mjs) 按模式解析 @layout。简版走 [ui/index.js](src/ui/index.js)，深海版走 [AbyssLayout.vue](src/ui/abyss/AbyssLayout.vue) |
| 简版与两版共用组件                   | [card](src/ui/card/) 放简版，范围设置、晾干和碎片记录在 [shared](src/ui/shared/)                                                                       |
| 深海版头像及反色条件                 | [ActorFaces.vue](src/ui/abyss/ActorFaces.vue)                                                                                                          |
| 颜色、位置、游动、色散、对话         | [scene.config.js](src/ui/abyss/scene.config.js)，参数表见 [README](README.md#调整画面)                                                                 |
| 海底绘制和交互                       | [scene](src/ui/abyss/scene/) 中 SeaStage 管图层与帧循环，geometry 管几何，ocean 画海水与小鱼，useLight 管输入                                          |
| 反色场景、渗透对话、底部进度         | [infiltration](src/ui/abyss/infiltration/) 中 DreamStage 和 TideMeter                                                                                  |
| 深海设置与范围 | [settings](src/ui/abyss/settings/) 管理草稿、批量保存及两处共用的角色选择框，权限计算见 [scope.mjs](src/core/scope.mjs) |
| 立绘表及预览                         | [portraits](src/ui/abyss/portraits/)。角色立绘、默认立绘、性别剪影依次回退                                                                             |
| 弹层与图标                           | [components](src/ui/abyss/components/) 封装 Reka 和 Solar。新图标还要加入 Vite 的双色图标列表                                                          |

[main.ts](src/main.ts) 创建一次面板并暴露 `window.undertidePanel` 这个 Promise。[App.vue](src/App.vue) 负责注入与挂载。新增界面组件时从布局组合，专属样式写入组件的 scoped CSS。保留各版全局样式表处理主题变量及基础样式。

## 房间数据与权限

- 以观看者 `EI.me` 判断本人。PL 切换头像只是查看，不能替他人操作。DK 选定目标后用 `%角色名%` 前缀代发。渲染范围与单个观看者的授权取交集，能查看角色卡不代表能查看私人碎片。前端过滤不能代替宿主权限。
- 角色数据按字段读取。先取 `角色.角色名.心境表`，再用别名读取属性。原句可以重复。状态 0 为干燥，1 为潮湿，2 为沉底，3 为沉底后晾干得到的湿格。只有潮汐池状态 1 计入渗透。心境表兼容数组、JSON 和按行取单元格，行号从 1 开始。宿主的未知变量占位符处理见[房间联调记录](../.codex/sandbox-room-debugging.md)。
- 沙盒局部变量保存梦境深度、梦的指针、角色范围、全览授权、立绘。DK 初始化仅补缺失值。场景类型、节拍和夜次不持久化。角色属性通过 EI.st 更新。[碎片读写](src/core/fragments.mjs) 统一使用角色变量「怪诞碎片」，原生表格只有「描述」一列。本人可添加，DK 可增删改及撤销。不迁移旧变量。
- 一次只实时订阅当前角色以控制 32 路订阅预算。其他可见角色约每 6 秒检查一次潮汐池，隐藏时暂停。头像提示可能稍有延迟。不要在头像扫描中发起结算。
- 检定和风干共用选择列表。首项潮湿只风干第一项，首项干燥只检定干燥项，空选硬撑。晾干单击执行，无弹窗。依次处理 wet、sunk 两阶段，按角色属性回写续批。若超时，先核对聊天记录和角色卡，沉底阶段仅用 `.dry sunk` 续跑，避免把本夜刚浮上来的湿格再次晾干。指令由房间规则脚本裁定，沙盒收到数据更新后重读。

## 两版渗透与异常恢复

1. 本人或 DK 查看至少三个潮汐池湿格的角色时进入流程。选择三个心境后填碎片。切换头像保留当前页面的草稿，刷新会丢失未提交内容。
2. 本人或 DK 主动提交，复查湿格后用 EI.st 一次沉底三格，用 EI.assign 一次批量保存角色碎片和指针加一，再发送公告。创建器和房间指令无需变动。
3. 渗透仅由角色卡决定。旧提议和事件变量保留但不读取、不写入。升级前未完成的结算需手动核对。多人可以同时进入场景，避免同时提交覆盖指针增量。
4. 批量写入失败时，提交者在同一页面补记，复查三格沉底、预期行号、描述和梦的指针，避免重复写入。刷新会丢失待补记内容。
5. EI.st 与 EI.msg 共享限流。公告会避开本机刚发出的指令，但 EI.msg 没有送达回执。缺公告时先检查记录，避免重新提交同一碎片。深海版操作提示走 EI.toast。

## 验收和发布

`pnpm run verify` 依次检查格式、运行 [面板测试](test/panel.test.mjs) 和 [场景测试](test/abyss.test.mjs)，然后对两版做类型检查、Vite 构建和官方 frame build/lint。它不会发布。单跑测试用 `pnpm test`。

| 版本     | 构建并检查           | 中间目录     | 单文件产物            | 绑定文件          | 发布                |
| -------- | -------------------- | ------------ | --------------------- | ----------------- | ------------------- |
| 简版     | pnpm run lint        | build/       | dist/index.html       | echois.json       | pnpm run push       |
| 深海手记 | pnpm run build:abyss | abyss/build/ | abyss/dist/index.html | abyss/echois.json | pnpm run push:abyss |

Vite 生成入口和 JS、CSS，官方 CLI 再内联成单文件。不要直接修改生成目录。发布脚本会重新构建。仅发布需要更新的一版，保留原作品绑定，版本历史用本地 Git 管理。发布后检查 CLI 返回的作品、revision 和绑定文件差异。令牌沿用环境配置，不写入仓库。

真实房间验收会产生聊天记录或修改角色数据。使用测试角色，先记录初始状态，依次核对以下行为。

- DK 从渗透场景进入设置，验证左侧增删、右侧下拉快捷项与角色名单、切角保留立绘草稿、返回自动保存、撤回修改和恢复默认。NPC 不显示可见范围。未设置权限的 PL 沿用原有 PC 范围，查看他人时无法代骰或结算，调整本机画面不写房间变量。
- 普通场景混选干湿心境，核对首项动作、保留项和发言身份。
- 核对三条指令已更新，潮汐池属性上限为 3。三格沉底后晾干应全部变为湿格，进度为 0/3（无其他湿格时）。刷新后仍可风干，恢复正常并再次检定后重新计数。
- 第三个潮汐池湿格触发反色头像和渗透，成长圈湿格不计入。
- 深海版在未授予 `allow-forms` 的沙盒 iframe 内分别用 DK、PL 点击「添加怪诞」。空白时提示填写细节，输入后点击或回车均应只新增一条并清空输入。
- 深海版从普通场景新增第三个湿格，渗透未结算时切到未触发的角色，确认右侧手记恢复、能在怪诞与检定间切换。检查点击怪诞文字原位编辑、关闭图标直接删除、撤销恢复和添加怪诞。来回切换两次复查。
- 无需 DK 在线时 PL 可独立提交。另测 DK 提交，核对每次只发一次公告、三个心境沉底、一条碎片、指针加一。刷新后检查持久化。
- 简版的本人和 DK 均能直接结算渗透。两版使用各自的沙盒进度，角色变量可能共享。

平台能力与限制以 [ei.d.ts](ei.d.ts) 和 [README 的运行环境与开发约束](README.md#运行环境与开发约束) 为准。新增依赖需可打包进单文件，运行时不依赖站外请求或 localStorage。
