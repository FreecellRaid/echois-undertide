# 《潮汐之下》回声岛适配

本仓库供管理员审核角色创建器、聊天指令和沙盒节点的源码，主要代码由 GPT 和 DeepSeek 完成。自动化维护从 [AGENTS.md](AGENTS.md) 进入。

| 模块                                   | 用途                                       |
| -------------------------------------- | ------------------------------------------ |
| [char-temple](char-temple/)            | 创建角色、恢复草稿、生成角色卡             |
| [data](data/)                          | 建卡预设、心境词库、梦境回声及规则速查索引 |
| [rulescript](rulescript/README.md)     | 配置和使用 `.tide`、`.wind`、`.dry`        |
| [sandbox-node](sandbox-node/README.md) | 简版与深海手记的预览、房间配置及发布       |

**沙盒查看权限**　简版和深海手记分别配置[角色可见范围](sandbox-node/README.md#角色可见范围)。默认情况下，PL 可以查看头像栏内所有 PC 的心境和怪诞碎片。若要限制查看范围，DK 可为每位 PL 指定名单。

## 角色卡与数据

在仓库根目录运行 `pnpm --dir char-temple dev`，使用本地 JSON 预览。运行 `pnpm --dir char-temple build` 后将 `char-temple/dist/index.html` 全文粘贴到回声岛内嵌 HTML 模板。

- 创建器通过 `EI.loadData` 读取 [建卡配置](data/character_preset.json)、[心境预设](data/mood_presets.json)和[心境关键词](data/mood_keywords.json)。三份文件需单独上传至模板或关联规则。指令通过 `getData(name)` 访问的数据需上传至关联规则。
- [速查索引](data/echo-tables.json)供规则主页和房间 `/q` 使用，公开表为 `mood_presets` 和 [dream_echoes](data/dream_echoes.json)。

字段以 [model.ts](char-temple/src/model.ts) 的 `evaluate()` 和 `payload()` 为准。姓名和完整潮汐池必填，成长圈可空。顶层 `version` 是平台协议版本，`scope.版本` 是建卡配置版本，`creatorState` 保留编辑状态。

- `scope.心境表` 先列潮汐池（pool），再列成长圈（growth）。每行含区域、原句、面向和别名。原句可重复，成长格可仅有别名。用最终别名查找 `attributes` 中的同名属性，包括自动添加的数字后缀。
- 潮汐池状态为正常（0）、湿（1）、沉底（2）和沉底后晾干的湿格（3）。仅潮汐池状态 1 计入渗透。成长圈上限为 1。旧卡升级见[晾干规则](rulescript/README.md#沉底后的晾干规则)。
- `scope.现实锚点` 保存描述，`attributes.锚点状态` 保存有效（0）、无效（1）或损毁（2）。
