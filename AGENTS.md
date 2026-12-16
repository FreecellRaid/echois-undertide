# 《潮汐之下》适配维护指南

本文件是全仓库唯一的 Agent 入口。按任务查阅下表，模块 README 保存具体操作，不另建交接文档。

| 任务                     | 实现与说明                                                                                                                                               | 从仓库根目录验证                     |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| 建卡、预设、草稿         | [角色卡约定](README.md#角色卡与数据) · [model.ts](char-temple/src/model.ts)                                                                              | `pnpm --dir char-temple build`       |
| 检定、风干、晾干         | [参数及用法](rulescript/README.md) · [共用状态](rulescript/mood-state.js)                                                                                | `node rulescript/build.mjs`          |
| 简版、深海手记、房间同步 | 先读[运行约束](sandbox-node/README.md#运行环境与开发约束)和[构建与发布](sandbox-node/README.md#构建与发布) · [源码导航](sandbox-node/README.md#源码导航) | `pnpm --dir sandbox-node run verify` |

## 维护约束

- 保持官方内容原样，包括 `echois-official-docs/`、`undertide-official-assets/` 和 [ei.d.ts](sandbox-node/ei.d.ts)。前两个目录未纳入 Git。平台协议查对应的 `charTemple.md`、`rule.md`、`rulescript.md` 或 `codeframe.md`。
- 规则以试玩版规则书印刷页码为准。建卡见 15–24 页，判定见 33–46 页，可选动作见 78–81 页。半自动表格速查与正文冲突时按正文处理，例如第 40 页渗透后三格均沉底。
- 使用用户默认的 pnpm store。禁止覆盖 `store-dir` 或建立临时 store。安装因沙盒权限失败时申请提权。修改源文件，生成目录由构建脚本更新。
- 变更角色字段或心境状态时，联查创建器、三条指令和两版沙盒。检定由聊天指令写入湿格，面板不得重复结算。渗透由本人或 DK 主动提交，订阅仅刷新。
- 上表命令只做本地验证。真实房间操作可能修改角色和聊天记录，按[房间验收](sandbox-node/README.md#房间验收)区分已验证和未验证项。发布时保留原作品绑定，令牌只从环境读取。
