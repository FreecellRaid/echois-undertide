# 《潮汐之下》回声岛适配

本仓库供管理员审核角色创建器、聊天指令和沙盒节点的源码，主要代码由 GPT 和 DeepSeek 完成。自动化维护从 [AGENTS.md](AGENTS.md) 进入。

| 模块                                      | 用途                                       |
| ----------------------------------------- | ------------------------------------------ |
| [packages/core](packages/core/mood.ts)    | 心境字段、区域、状态解析、风干和晾干规则   |
| [character-template](character-template/) | 创建角色、恢复草稿、生成角色卡             |
| [data](data/)                             | 建卡预设、心境词库、梦境回声及规则速查索引 |
| [rulescript](rulescript/README.md)        | 配置和使用 `.tide`、`.wind`、`.dry`        |
| [sandbox-node](sandbox-node/README.md)    | 简版、深海手记和梦境 98 的配置、操作与发布 |

**沙盒查看权限**　每个房间选用一个沙盒，由 DK 配置[角色可见范围](sandbox-node/README.md#角色可见范围)。默认情况下，PL 可以查看头像栏内所有 PC 的心境和怪诞碎片。若要限制查看范围，DK 可为每位 PL 指定名单。

## 当前进度

2027-01-01 核对了回声岛的七个作品。创建器和三条指令的当前稿、三个沙盒的代码节点均与本地构建一致。版本号、原稿 ID 和核对结果见[更新记录](CHANGELOG.md)。

| 模块                                              | 已实现                                           | 回声岛状态                     |
| ------------------------------------------------- | ------------------------------------------------ | ------------------------------ |
| [角色创建器](#角色卡与数据)                       | 五列心境表、简称补全、草稿恢复、现实锚点         | [公开，已发布 v1](https://echois.fun/p-BlK6aL5HqQ?type=CharTemplate) |
| [聊天指令](rulescript/README.md#用法)             | 按简称自动记格、按数量无卡检定、硬撑、风干和晾干 | 三条均公开待审，暂无已发布版本 |
| [简版](sandbox-node/README.md#简版)               | 头像状态同步、检定草稿、手记尺寸调节             | [公开，v2，revision 36](https://echois.fun/sandbox-work-44cc37d00e0c535ca3cdc5d0895e6abb) |
| [深海手记](sandbox-node/README.md#美术版深海手记) | 静观模式、随机鱼群、分层光束与透视梦钟           | [公开，v1，revision 61](https://echois.fun/sandbox-work-d7ae67a4be605e5684987611357e7f73) |
| [梦境 98](sandbox-node/README.md#梦境-98)         | 多角色窗口、布局保存、WebGL 2 场景、发言终端和立绘 | 私密，v1，revision 23         |

**试跑范围**　作者房间可加载 `.tide`、`.wind` 和 `.dry` 的当前稿。普通房间使用已发布版本，三条指令仍需等待审核通过。下方试跑步骤以作者测试房间为例。

## 试跑一局

1. **准备角色。** 在作者测试房间用新版创建器建卡，填好姓名和 12 格潮汐池。给一个正常心境取简称「橘子糖」，方便对照下方示例。成长圈可以留空。
2. **选择面板。** [简版](sandbox-node/README.md#简版)适合直接读文字和调整梦的指针，[深海手记](sandbox-node/README.md#美术版深海手记)用鱼群与气泡展示心境，[梦境 98](sandbox-node/README.md#梦境-98)支持同时打开多个角色窗口。DK 先在所用沙盒核对[可见名单](sandbox-node/README.md#角色可见范围)。
3. **测试检定。** 用该角色发言，输入 `.tide 橘子糖`。确认「橘子糖」变为湿格，再输入 `.wind 橘子糖` 恢复正常。大失败可能额外打湿一个心境，详见[指令用法](rulescript/README.md#用法)。
4. **测试渗透。** 按[房间验收步骤](sandbox-node/README.md#心境结算验收)检查沉底、晾干和再次检定。同一角色每夜只执行一次完整晾干。

只想看界面时，可直接使用[本地预览](sandbox-node/README.md#快速开始)。预览使用模拟角色，不会写入真实房间。

## 本地构建与回声岛 CLI

使用 Node.js 22.12+（CI 使用 24）和 pnpm 10.33.2。在仓库根目录运行以下命令，本地验证无需作者令牌。

```sh
pnpm install --frozen-lockfile
pnpm build:abyss  # 示例，只构建深海手记
```

整个 workspace 共用一份 [锁文件](pnpm-lock.yaml)。外部依赖版本在 [pnpm-workspace.yaml](pnpm-workspace.yaml) 的 `catalog` 中统一指定，各包用 `catalog:` 引用。更新依赖时修改 catalog，运行 `pnpm install`，检查锁文件差异并重跑验证。内部包用 `workspace:*`，CLI 和 Prettier 由根项目安装。

在根目录运行 `pnpm build:<作品名>`，会检查相关类型、打包、执行官方 CLI 静态检查、核对绑定和源码链接，并运行相关测试。HTML 还会检查脚本和样式是否内联。通过后只更新根目录 `dist/` 中对应的文件，其他文件可能来自之前的构建。

| 作品     | 构建并验证            | 最终产物             |
| -------- | --------------------- | -------------------- |
| 角色卡   | `pnpm build:template` | `dist/template.html` |
| 检定     | `pnpm build:tide`     | `dist/tide.js`       |
| 风干     | `pnpm build:wind`     | `dist/wind.js`       |
| 晾干     | `pnpm build:dry`      | `dist/dry.js`        |
| 简版     | `pnpm build:card`     | `dist/card.html`     |
| 深海手记 | `pnpm build:abyss`    | `dist/abyss.html`    |
| 梦境 98  | `pnpm build:dream`    | `dist/dream.html`    |

官方 CLI 要求入口位于项目目录内。构建脚本在根目录 `dist/.build/` 内为每次运行创建独立的临时项目，按原 `echois.json` 的 `entry` 放置文件。检查和测试通过后，单文件移入 `dist/`，临时项目自动清理。运行 `pnpm clean` 可清理七份产物和残留的临时目录，保留作品配置和本机发布基线。

| 任务                           | 根目录命令                                                               |
| ------------------------------ | ------------------------------------------------------------------------ |
| 预览建卡和三个沙盒布局         | `pnpm dev:template`、`pnpm dev:card`、`pnpm dev:abyss`、`pnpm dev:dream` |
| 分组构建并验证                 | `pnpm verify:template`、`pnpm verify:scripts`、`pnpm verify:frames`      |
| 构建全部并运行各作品测试       | `pnpm build`                                                             |
| 构建三条指令并与建卡、面板联测 | `pnpm test`                                                              |
| 全量验证                       | `pnpm verify`                                                            |
| 查看官方 CLI                   | `pnpm exec echois --help`                                                |

修改共享心境规则、角色字段或构建流程后，运行 [全量验证](package.json)。它会检查格式、构建七个作品、核对作品 ID 唯一性和规则绑定一致性，并运行跨模块联测。发布测试使用官方 CLI、临时基线和本机模拟服务，检查七个作品的提交内容、版本回写和冲突处理，不写入回声岛。[GitHub Actions](.github/workflows/verify.yml) 在推送与 PR 时运行同一流程，不使用作者令牌或自动发布。房间内的角色权限、多人同步和宿主行为需另做[房间验收](sandbox-node/README.md#房间验收)。

## 图片资源管理

创建器、简版、深海手记和梦境 98 共用 [assets/images/](assets/images/) 和 [assets/manifest.json](assets/manifest.json)。例如将立绘放在 `assets/images/portrait.webp`，在 Vue 组件中按相对 `assets/` 的路径静态导入。

```vue
<script setup lang="ts">
import portrait from "echois-image:images/portrait.webp";
</script>

<template>
    <img :src="portrait" alt="角色立绘" />
</template>
```

- **本地预览**优先读取同路径的 `local/assets/images/portrait.webp`，再读取正式原图。`local/assets/` 不进 Git、不上传、不参与正式构建。仅在本机试用的图片放这里。
- **检查和上传**在仓库根目录执行。同步会递归扫描 `assets/`，包括尚未被引用的图片，跳过隐藏文件和目录内的符号链接。仅放入可分发的图片。

```sh
pnpm assets:sync --dry-run  # 列出新增或变更的路径与 SHA-256，无需令牌
pnpm assets:check           # 有待同步图片时返回非零状态
pnpm assets:sync            # 写入目标房主素材库，逐张更新清单
```

真实上传需要房主授权 Bot 的 `author.library.add` 权限，并从环境读取 `ECHOIS_ROOM_ID` 和 `ECHOIS_BOT_TOKEN`。上传消耗房主额度。脚本直传不超过 10 MiB 的 PNG、JPG、JPEG、WebP 和 GIF。待同步列表中有 AVIF 或超限图片时，先转换或手动处理再运行上传。失败或超时后先核对素材库，已写入清单的成功项会自动跳过。切换房主时重新确认引用是否可用。

手动上传后也可在清单中按以下格式填写预检哈希和素材库引用，替换示例值后提交清单。

```json
{
    "images/portrait.webp": { "hash": "64 位小写十六进制哈希", "src": "echois-文件名.webp" }
}
```

**正式构建**只把引用写入产物。引用缺少映射或原图与哈希不符时构建失败。原图缺席时可仅凭清单构建，删除原图不会删除清单项或线上素材。沙盒用 `<img :src>` 显示站内图片，[梦境 98 的 WebGL 2 场景](sandbox-node/README.md#梦境-98-源码)通过 `EI.loadAsset` 读取纹理素材。CSS 的 `url()` 不会解析站内引用。创建器里的站内图片显示还需在回声岛实测。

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

下列命令会写入回声岛。每次只选本次需要更新的作品，命令会先执行对应的 `pnpm build:<作品名>`，通过后将根目录产物、原作品配置和本机基线放入临时项目，调用官方 CLI 发布。回执和绑定核对通过后才更新原目录的 `echois.local.json`。请使用表中的命令，直接向 CLI 传入源码目录无法读取集中产物。仅做本地检查时使用上方构建命令。

| 作品                                       | 根目录命令           | 操作结果             |
| ------------------------------------------ | -------------------- | -------------------- |
| [创建器](character-template/echois.json)   | `pnpm push:template` | 保存当前稿           |
| [检定](rulescript/tide/echois.json)        | `pnpm push:tide`     | 保存当前稿           |
| [风干](rulescript/wind/echois.json)        | `pnpm push:wind`     | 保存当前稿           |
| [晾干](rulescript/dry/echois.json)         | `pnpm push:dry`      | 保存当前稿           |
| [简版](sandbox-node/echois.json)           | `pnpm push:card`     | 发布简版代码节点     |
| [深海手记](sandbox-node/abyss/echois.json) | `pnpm push:abyss`    | 发布深海手记代码节点 |
| [梦境 98](sandbox-node/dream/echois.json)  | `pnpm push:dream`    | 发布梦境 98 代码节点 |

1. 确认本次范围。若共享数据有改动，先核对平台规则数据文件及四个模块的兼容性。作品命令不会上传规则级 JSON。
2. 模板和指令保存后，[发布脚本](scripts/push.mjs) 核对回执的 ID 与本机 revision。待审稿只读。作者自己房间下次加载会采用当前指令稿，其他普通房间使用已发布版本。在预设游戏试跑，并在网页完成公开或送审。
3. 沙盒先核对云端节点代码与本机基线，推送后重新拉取，比对作品、节点、版本、revision 和完整 HTML。任一步失败就暂停后续发布。如已收到保存回执，先确认云端现状再决定是否重试。
4. 完整发布时，在[更新记录](CHANGELOG.md)记下已核实的作品、版本和 revision，与代码一并完成最后一次本地提交。需要 GitHub 同步时再按授权推送。整套适配的稳定版本可另打 Git 标签，如 `v1.0.0`，标签推送也需单独指定。Git 操作和回声岛发布彼此独立。

## 角色卡与数据

在仓库根目录运行 `pnpm dev:template`，使用本地 JSON 预览。最终文件为 `dist/template.html`。模板配置省略 `cover` 和 `dataFiles`，保存时保留线上封面与数据文件设置。

- 创建器通过 `EI.loadData` 读取 [建卡配置](data/character_preset.json)、[心境预设](data/mood_presets.json)和[心境关键词](data/mood_keywords.json)。三份文件需单独上传至模板或关联规则。指令通过 `getData(name)` 访问的数据需上传至关联规则。
- [速查索引](data/echo-tables.json)供规则主页和房间 `/q` 使用，公开表为 `mood_presets` 和 [dream_echoes](data/dream_echoes.json)。

字段以 [model.ts](character-template/src/model.ts) 的 `evaluate()` 和 `payload()` 为准。姓名和完整潮汐池必填，成长圈可空。顶层 `version` 是平台协议版本，`scope.版本` 是建卡配置版本，`creatorState` 保留编辑状态。

- 创建器按最终简称生成「心境索引」分组的角色属性，例如 `"橘子糖": {"value": 0, "category": "心境索引"}`。平台按属性名字典序展示，属性值统一为 0。检定和风干用属性名补全，结算不读写属性数值。重新提交时会重建索引。直接编辑心境表时，增删心境或修改简称需同步更新对应属性，仅调整行序无需修改属性。简称不可与角色字段同名。
- `scope.心境表` 保存下方五列数据。潮汐池建卡时可选正常、湿格、沉底。已有的 `*湿格` 只显示并保留，不能手动设置。
- `scope.现实锚点` 保存描述，`scope.锚点状态` 保存有效（0）、失效（1）或已献出（2）。

## 角色变量与结算

心境内容与状态以角色变量 `心境表` 为准。新版不兼容旧卡和旧配置，切换前请先[备份并重建](#房间验收与切换)。

### 心境表

建卡时写入 `scope.心境表`。下面截取两行示例，所有行保持相同的列名和顺序。

| 简称   | 心境                         | 区域   | 面向 | 状态 |
| ------ | ---------------------------- | ------ | ---- | ---- |
| 橘子糖 | 抽屉里永远藏着一颗橘子糖     | 潮汐池 | 亮面 | 正常 |
| 末班车 | 我开始害怕站台上只剩我一个人 | 成长圈 | 暗面 | 湿格 |

- **简称**放第一列，省去编号。沙盒可直接读取 `角色.阿遥.心境表.橘子糖.状态`。沿用最多 8 字、全表唯一、自动生成和重名加后缀的规则。纯数字会被平台当作行号，点号会拆分路径。简称可用文字、数字和下划线。为避免与指令参数冲突，不能以 w 或 W 开头，也不能使用 m 或 M 加数字的组合。
- **心境**用一句话，最多 50 字。潮汐池必填且不重复，成长圈沿用可只填简称的约定。创建器输入、预设导入、草稿恢复和保存共用校验，超长时定位到具体格，不截断。
- **区域、面向、状态**分别使用【潮汐池】【成长圈】、【亮面】【暗面】、`正常`、`湿格`、`沉底`、`*湿格`。先排 12 格潮汐池，亮暗数量差不超过 2，再排至多 6 格成长圈，空格不写入。成长圈只能为正常或湿格。

### 状态与结算

| 潮汐池状态 | 可用于检定 | 计入渗透 | 单格风干 `.wind` | 整池晾干 `.dry` |
| ---------- | ---------- | -------- | ---------------- | --------------- |
| `正常`     | 可以       | 否       | 不可用           | 保持正常        |
| `湿格`     | 否         | 是       | 恢复正常         | 恢复正常        |
| `沉底`     | 否         | 否       | 不可用           | 变为 `*湿格`    |
| `*湿格`    | 否         | 否       | 恢复正常         | 恢复正常        |

成长圈只有正常和湿格两种状态，可以检定、风干，不参与渗透或晾干。

- **检定。** 按简称使用 `.tide` 时，指令负责写入湿格。按数量检定需要手动记格。`.tide` 与 `.tide 0` 均为硬撑。详见[检定参数与示例](rulescript/README.md#用法)。
- **渗透。** 潮汐池有至少三个普通湿格时，本人或 DK 选择三个不同的普通湿格，填写怪诞碎片并提交。三格一起沉底，新增一条碎片，梦的指针加一。订阅只刷新显示。
- **晾干。** 一次 `.dry` 按执行前的状态处理整池。刚从沉底恢复的格子保留星号，下一次晾干才会恢复正常。分阶段操作见[晾干规则](rulescript/README.md#沉底后的晾干规则)。

试玩版第 40、46 页规定三格一起沉底，晾干时沉底只恢复一格。本项目将沉底经晾干恢复的心境直接记为 `*湿格`（半角星号）。它不能用于检定，也不计入渗透。风干或下一次晾干后恢复正常，再次检定产生的普通湿格重新计入渗透。

### 写入与容量

- 指令读一次 `getAttr(character, "心境表")`，在内存完成全部变更，有变化才返回一条 `setField`，目标为 `self`，路径为 `心境表`，值为完整数组。
- 指令的 `setField` 和沙盒的 `EI.assign` 都限制单值 JSON 最多 2048 字符。18 行五列、每行 8 字简称和 50 字心境，全正常的普通中文样例为 1927 字符，每个 `*湿格` 多占 1 字符。引号、反斜杠或部分表情可能超限。建卡和写入前都检查 `JSON.stringify(表).length`，超限时显示实际长度和需缩减量，保留原表。二次开发添加的列也计入长度，改状态时保留其他列。
- 按同一角色一次由一人操作设计。手动改格和指令共用整表写入逻辑。渗透用一次 `EI.assign` 批量提交三格状态、碎片和指针，成功后再公告。回执丢失时先核对结果，避免重复推进指针。

### 房间验收与切换

旧卡中的 `渗透豁免` 名单不再读取，也不会自动转换。旧表中仍写作 `湿格` 的潮汐池心境都会计入渗透。

1. **备份并重建。** 记录该房间的创建器、指令和沙盒版本，备份角色、草稿、碎片、进度、名单和立绘。用新版创建器重建测试卡。
2. **检查房间。** DK 核对房间的梦的指针和角色可见范围。深海手记另查角色立绘和默认立绘。梦境 98 使用宿主的第一立绘位。
3. **验证建卡和指令。** 核对房间实际加载的创建器与三条指令。修改简称并重新提交，检查旧候选移除、新候选可选。按[指令验收步骤](rulescript/README.md#房间验收)检查有卡、无卡和暗骰场景。
4. **验证所选沙盒。** 按[房间验收](sandbox-node/README.md#房间验收)分别以 DK、本人和旁观 PL 操作。核对三格沉底、晾干、刷新、风干和再次检定的计数。
5. **切换使用。** 按[发布流程](#发布流程)核对原绑定，确认房间使用的创建器、指令、沙盒和角色数据配套后再恢复跑团。若部分失败，暂停混用，按备份恢复同一套作品与数据。

## 后续计划

物品联动仍在设计中，包括可复制的【现实锚点】、DK 的【下一夜】和【锚点】重投。当前角色卡只记录现实锚点的描述和状态。
