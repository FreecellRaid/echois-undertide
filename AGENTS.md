# 《潮汐之下》适配维护指南

本文件是全仓库唯一的 Agent 入口。按任务查阅下表，模块 README 保存具体操作，不另建交接文档。

| 任务                         | 实现与说明                                                                                                                                               | 从仓库根目录验证                                       |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| 建卡、预设、草稿             | [角色卡约定](README.md#角色卡与数据) · [model.ts](character-template/src/model.ts)                                                                       | `pnpm build:template`                                  |
| 检定、风干、晾干             | [参数及用法](rulescript/README.md) · [共用状态](rulescript/mood-state.ts)                                                                                | `pnpm build:tide`、`pnpm build:wind`、`pnpm build:dry` |
| 简版、深海手记、房间同步     | 先读[运行约束](sandbox-node/README.md#运行环境与开发约束)和[构建与发布](sandbox-node/README.md#构建与发布) · [源码导航](sandbox-node/README.md#源码导航) | `pnpm build:card`、`pnpm build:abyss`                  |
| 梦境 98 桌面、角色窗口、演出 | [操作说明](sandbox-node/README.md#梦境-98) · [源码导航](sandbox-node/README.md#梦境-98-源码) · [作品绑定](sandbox-node/dream/echois.json)                | `pnpm build:dream`                                     |

在仓库根执行 `pnpm install --frozen-lockfile`。日常按上表验证涉及的作品，最终产物集中在根目录 `dist/`。三条指令或三个沙盒布局可分别运行 `pnpm verify:scripts`、`pnpm verify:frames`。改动角色字段、共享心境逻辑或构建流程后执行 `pnpm verify`。依赖版本统一在 [catalog](pnpm-workspace.yaml) 维护。跨模块心境规则见 [core](packages/core/mood.ts)，发布与版本记录见[发布流程](README.md#发布流程)。

## 维护约束

- 保持官方内容原样，包括 `echois-official-docs/`、`undertide-official-assets/` 和 [ei.d.ts](sandbox-node/ei.d.ts)。前两个目录未纳入 Git。平台协议查对应的 `charTemple.md`、`rule.md`、`rulescript.md` 或 `codeframe.md`。
- 规则以试玩版规则书印刷页码为准。建卡见 15–24 页，判定见 33–46 页，可选动作见 78–81 页。半自动表格速查与正文冲突时按正文处理，例如第 40 页渗透后三格均沉底。
- 使用用户默认的 pnpm store。禁止覆盖 `store-dir` 或建立临时 store。安装因沙盒权限失败时申请提权。修改源文件，生成目录由构建脚本更新。
- 变更角色字段或心境状态时，联查创建器、三条指令和三个沙盒布局。检定由聊天指令写入湿格，面板不得重复结算。渗透由本人或 DK 主动提交，订阅仅刷新。
- 上表命令只做本地验证。真实房间操作可能修改角色和聊天记录，按[房间验收](sandbox-node/README.md#房间验收)区分已验证和未验证项。发布时保留原作品绑定，令牌只从环境读取。
- 完成改动并通过本地验证后，主动将本次任务的改动提交到本地 Git。仅在用户明确要求推送时才推送，按用户指定的范围执行。以往的推送授权不延续到后续任务。
- 用户要求完整推送沙盒更新时，先将涉及的版本推送到回声岛，核对作品绑定和 revision，再将版本号变更与其余改动一并做最后一次 Git 提交，最后推送到 GitHub。回声岛发布失败时先处理失败项，暂缓最后一次提交和 GitHub 推送。
- 每次发布到回声岛时需要同步更新 [CHANGELOG](CHANGELOG.md)

## Git 提交信息

所有提交信息统一使用以下格式。方括号表示占位符，实际提交时去掉方括号。英文冒号后留一个空格，标题与正文之间空一行，正文用无序列表逐条说明改动。

```markdown
[类型]-[模块]: [简介]

- 详情点1
- 详情点2
```

例如

```markdown
feat-node: 新增角色立绘自定义功能

- 支持玩家上传自定义角色立绘
- 在角色面板中预览所选立绘
```
