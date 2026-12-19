# 《潮汐之下》回声岛适配

本仓库供管理员审核角色创建器、聊天指令和沙盒节点的源码，主要代码由 GPT 和 DeepSeek 完成。自动化维护从 [AGENTS.md](AGENTS.md) 进入。

| 模块                                      | 用途                                       |
| ----------------------------------------- | ------------------------------------------ |
| [packages/core](packages/core/mood.ts)    | 心境字段、区域、状态解析、风干和晾干规则   |
| [character-template](character-template/) | 创建角色、恢复草稿、生成角色卡             |
| [data](data/)                             | 建卡预设、心境词库、梦境回声及规则速查索引 |
| [rulescript](rulescript/README.md)        | 配置和使用 `.tide`、`.wind`、`.dry`        |
| [sandbox-node](sandbox-node/README.md)    | 简版与深海手记的预览、房间配置及发布       |

**沙盒查看权限**　简版和深海手记分别配置[角色可见范围](sandbox-node/README.md#角色可见范围)。默认情况下，PL 可以查看头像栏内所有 PC 的心境和怪诞碎片。若要限制查看范围，DK 可为每位 PL 指定名单。

## 本地构建与回声岛 CLI

使用 Node.js 22.12+（CI 使用 24）和 pnpm 10.33.2。在仓库根目录运行以下命令，本地验证无需作者令牌。

```sh
pnpm install --frozen-lockfile
pnpm run verify
```

整个 workspace 共用一份 [锁文件](pnpm-lock.yaml)。外部依赖版本在 [pnpm-workspace.yaml](pnpm-workspace.yaml) 的 `catalog` 中统一指定，各包用 `catalog:` 引用。更新依赖时修改 catalog，运行 `pnpm install`，检查锁文件差异并重跑验证。内部包用 `workspace:*`，CLI 和 Prettier 由根项目安装。

| 任务                     | 根目录命令                                                          |
| ------------------------ | ------------------------------------------------------------------- |
| 预览建卡、简版、深海手记 | 分别运行 `pnpm dev:template`、`pnpm dev:card`、`pnpm dev:abyss`     |
| 单独检查                 | `pnpm verify:template`、`pnpm verify:scripts`、`pnpm verify:frames` |
| 三条指令与建卡、面板联测 | `pnpm test`                                                         |
| 查看官方 CLI             | `pnpm exec echois --help`                                           |

[全量验证](package.json) 检查格式、类型、构建、官方静态检查及测试，最后核对六份产物的首行 GitHub 链接、HTML 内联和作品绑定。[GitHub Actions](.github/workflows/verify.yml) 在推送与 PR 时运行同一流程，不使用作者令牌或自动发布。房间内的角色权限、多人同步和宿主行为需另做[房间验收](sandbox-node/README.md#房间验收)。

## 发布流程

### 绑定与首次准备

各作品的 `echois.json` 随 Git 保存入口、作品 ID 和配置。各目录的 `echois.local.json` 由 CLI 管理，保存本机 revision、附件或代码校验值，仅存于本机。使用作者接口时从环境读取 `ECHOIS_TOKEN`。

新设备或存在版本冲突时，按对应配置的 ID 拉到**新的空目录**。下面以检定、创建器和简版为例。

```sh
pnpm exec echois script pull w2czaSt5an --dir /tmp/undertide-tide-review
pnpm exec echois template pull BlK6aL5HqQ --dir /tmp/undertide-template-review
pnpm exec echois frame pull 44cc37d00e0c535ca3cdc5d0895e6abb --node c3694241-5a12-4bc5-8972-e37948f3036a --dir /tmp/undertide-card-review
```

核对原稿、规则、参数、附件和本地构建，合并差异，再把拉取的 `echois.local.json` 放到对应作品目录。不要直接向源码目录拉取，也不要用新建项目或强制覆盖解决冲突。

### 按作品发布

下列命令会写入回声岛。每次只选本次需要更新的作品，命令会先执行全量验证。仅做本地检查时运行 `pnpm verify` 即可。

| 作品                                       | 根目录命令           | 操作结果             |
| ------------------------------------------ | -------------------- | -------------------- |
| [创建器](character-template/echois.json)   | `pnpm push:template` | 保存当前稿           |
| [检定](rulescript/tide/echois.json)        | `pnpm push:tide`     | 保存当前稿           |
| [风干](rulescript/wind/echois.json)        | `pnpm push:wind`     | 保存当前稿           |
| [晾干](rulescript/dry/echois.json)         | `pnpm push:dry`      | 保存当前稿           |
| [简版](sandbox-node/echois.json)           | `pnpm push:card`     | 发布简版代码节点     |
| [深海手记](sandbox-node/abyss/echois.json) | `pnpm push:abyss`    | 发布深海手记代码节点 |

1. 确认本次范围。若共享数据有改动，先核对平台规则数据文件及四个模块的兼容性。作品命令不会上传规则级 JSON。
2. 模板和指令保存后，[发布脚本](scripts/push.mjs) 核对回执的 ID 与本机 revision。待审稿只读。作者自己房间下次加载会采用当前指令稿，其他普通房间使用已发布版本。在预设游戏试跑，并在网页完成公开或送审。
3. 沙盒先核对云端节点代码与本机基线，推送后重新拉取，比对作品、节点、版本、revision 和完整 HTML。任一步失败就暂停后续发布。如已收到保存回执，先确认云端现状再决定是否重试。
4. 完整发布时，在[更新记录](CHANGELOG.md)记下已核实的作品、版本和 revision，与代码一并完成最后一次本地提交。需要 GitHub 同步时再按授权推送。整套适配的稳定版本可另打 Git 标签，如 `v1.0.0`，标签推送也需单独指定。Git 操作和回声岛发布彼此独立。

## 角色卡与数据

在仓库根目录运行 `pnpm dev:template`，使用本地 JSON 预览。内嵌模板入口为 `character-template/dist/index.html`。模板配置省略 `cover` 和 `dataFiles`，保存时保留线上封面与数据文件设置。

- 创建器通过 `EI.loadData` 读取 [建卡配置](data/character_preset.json)、[心境预设](data/mood_presets.json)和[心境关键词](data/mood_keywords.json)。三份文件需单独上传至模板或关联规则。指令通过 `getData(name)` 访问的数据需上传至关联规则。
- [速查索引](data/echo-tables.json)供规则主页和房间 `/q` 使用，公开表为 `mood_presets` 和 [dream_echoes](data/dream_echoes.json)。

字段以 [model.ts](character-template/src/model.ts) 的 `evaluate()` 和 `payload()` 为准。姓名和完整潮汐池必填，成长圈可空。顶层 `version` 是平台协议版本，`scope.版本` 是建卡配置版本，`creatorState` 保留编辑状态。

- `scope.心境表` 先列潮汐池（pool），再列成长圈（growth）。每行含区域、原句、面向和别名。潮汐池原句需唯一，成长格可仅有别名。用最终别名查找 `attributes` 中的同名属性，包括自动添加的数字后缀。
- 潮汐池状态为正常（0）、湿（1）、沉底（2）和沉底后晾干的湿格（3）。仅潮汐池状态 1 计入渗透。成长圈上限为 1。旧卡升级见[晾干规则](rulescript/README.md#沉底后的晾干规则)。
- `scope.现实锚点` 保存描述，`attributes.锚点状态` 保存有效（0）、失效（1）或已献出（2）。
