# 更新记录

## 未发布

- 修复编辑角色卡后失效的渗透豁免阻止沙盒读取心境表的问题。两版按空名单计算，DK 端复查后清空整份失效名单。

## 2026-12-20 · 六个作品统一更新

- 两版沙盒用「\*潮湿」标记暂不计入渗透的湿格。简版沿用普通湿格样式，深海手记只显示鱼的轮廓。风干和渗透计数规则不变。
- 简版与深海手记按行订阅当前角色的心境状态，合并批量通知，解决检定、风干后整表没有通知导致面板停留在旧状态的问题。
- 创建器生成的「心境索引」属性值统一为 0，避免按属性名排序后显示错落的行号。已有角色重新提交后生效。
- 两版每次打开添加角色时刷新玩家名单，保留未保存的设置。创建器和三条指令包含下方记录的简称补全与消息提示更新。

代码 `a7b5d5f` 通过全量验证（70 项测试）。六个作品沿用原绑定，回读代码和 revision 与本地一致。两版沙盒更新原版本，创建器和三条指令保存为私密当前稿，未公开或送审。创建器原封面附件下载返回 403，HTML 通过作者接口独立核对。本次未做真实房间验收。

| 作品 | 原稿 ID 或 versionId | revision |
| --- | --- | --- |
| 角色卡 | `BlK6aL5HqQ` | `4db2184f73a201d7ef4e1a66db8bfc5cf29f4791f24334ee2edec3f87dab1f6a` |
| .tide | `w2czaSt5an` | `f5a53ba8f12188cac941606e5be32d9d789738e4d2b21c13772e5b0ca6ded562` |
| .wind | `2IBLRPbYzA` | `ca995a85a8826d7e7d11ccfd76e437996c8fecca09a01598e5e5cdf51df3a901` |
| .dry | `yjMGQu0271` | `6e4880d628ada20e47ff2dc8bb1988085acf125eac4766bd279973dadd3931b1` |
| 简版 v2 | `MeykkOsvyw` | `23` |
| 深海手记 v1 | `OQgIxzo8D2` | `42` |

## 2026-12-20 · 简称补全与检定提示（本地进度）

- 创建器改用「心境索引」分组的角色属性提供简称补全，属性值记录行号。检定和风干仍以心境表结算。锚点状态移入角色变量。
- 无需模板即可使用 `.tide 1` 至 `.tide 3`，由玩家手动记格。`.tide` 等同于 `.tide 0`，硬撑大失败时尝试追加湿格。
- 检定合并提示所用心境和额外湿格，暗骰仅提示本人。风干列出简称，晾干汇总变为湿格和正常的数量。三条指令的[示例](rulescript/README.md#消息提示)统一使用「心境1」「心境2」「心境3」。
- 本地提交 `8e5d840` 通过 `pnpm verify`，六份产物构建成功，66 项测试通过。最新消息提示尚未推送，真实房间验收待完成。

## 2026-12-19 · 独立构建与推送验证

六个作品分别构建并推送，回读确认绑定、revision 和代码与本地一致。角色卡和三条指令仅保存当前稿。两版沙盒沿用原版本。

| 作品 | 原稿 ID 或 versionId | revision |
| --- | --- | --- |
| 角色卡 | `BlK6aL5HqQ` | `421f87c11a9cd60aa79daa9259b5269ef2edc572bacc8da66c11076046c2e32e` |
| .tide | `w2czaSt5an` | `49d6f8805087af846fd30c3390a26021af89d0cb8096356f37f3f08a07aea8a3` |
| .wind | `2IBLRPbYzA` | `65df74fa0ab94aa29fd38e1728810ac9e1fabaa2628c971b6bbd6a83cd995739` |
| .dry | `yjMGQu0271` | `cf5428036a5ce0e38e53f9e2013778a84415516cdcb6e9047ed487518ae50ea6` |
| 简版 v2 | `MeykkOsvyw` | `21` |
| 深海手记 v1 | `OQgIxzo8D2` | `39` |

## 2026-12-19 · 角色变量重构

- 创建器、三条聊天指令和两版沙盒共用 pnpm workspace、依赖版本表和心境规则。
- 增加从建卡到渗透、晾干、风干的联测，按作品构建和发布。
- 心境表改为简称、心境、区域、面向、状态五列。使用新版角色卡并重建房间配置。
- 同步检定和风干的简称补全配置，修正晾干说明。四份私密稿和两版沙盒均已核对代码。

| 作品 | 状态或版本 | 原稿 ID 或 versionId | revision |
| --- | --- | --- | --- |
| [创建器](https://echois.fun/p-BlK6aL5HqQ?type=CharTemplate) | 私密草稿 | `BlK6aL5HqQ` | `b96fe1a57550f1f520016e41644dae7afb7cdcfa46001441d8300678172efbe8` |
| [.tide](https://echois.fun/p-w2czaSt5an?type=RuleScript) | 私密草稿 | `w2czaSt5an` | `b7f04ed36bba487716a6ee243020d42e2373def1f9abc3d304b62312ae1e1790` |
| [.wind](https://echois.fun/p-2IBLRPbYzA?type=RuleScript) | 私密草稿 | `2IBLRPbYzA` | `97ab9898da68bc68913f118414ae53f75781b6ee6ea185bcfbc7cd3e67028cc2` |
| [.dry](https://echois.fun/p-yjMGQu0271?type=RuleScript) | 私密草稿 | `yjMGQu0271` | `c55b78803ab337e6aa0bdb78dbc1a785b72aa4a50cfe48075bbfbb37947ee962` |
| [简版](https://echois.fun/sandbox-work-44cc37d00e0c535ca3cdc5d0895e6abb) | v2 | `MeykkOsvyw` | 20 |
| [深海手记](https://echois.fun/sandbox-work-d7ae67a4be605e5684987611357e7f73) | v1 | `OQgIxzo8D2` | 38 |

## 2026-12-19 · 沙盒发布基线

| 作品 | 平台版本 | versionId | revision |
| --- | --- | --- | --- |
| [简版](https://echois.fun/sandbox-work-44cc37d00e0c535ca3cdc5d0895e6abb) | 2 | `MeykkOsvyw` | 13 |
| [深海手记](https://echois.fun/sandbox-work-d7ae67a4be605e5684987611357e7f73) | 1 | `OQgIxzo8D2` | 31 |

简版已发布包含源码链接的构建。深海手记沿用此前版本。表中保留整理仓库前最后核对的版本，后续发布按日期追加记录。
