/**
 * 回声岛代码节点 `window.EI` API —— 唯一真源（ADR 0029）。
 *
 * 兼容承诺：已发布成员的语义永不改变；废弃成员（@deprecated）对所有作品版本永远可用；
 * 错误码字符串永不挪作他用。新增能力时 `EI.version` 加一。
 *
 * 路径约定（assign / read / subscribe 的 path、parse 的模板）：
 * - 默认命名空间是「变量.」（本沙盒变量），scope='db' 时是「全局.」
 * - 列表 / 表格下标从 1 开始；表格可用首列行键代替下标（`商店.生命药水.价格`）
 * - 角色变量写完整路径 `角色.<展示名>.<字段>`（`pl.` 等同 `角色.`）
 * - 直接访问 `EI.localVariables` 等快照得到的是原生 JS 数组，下标从 0 开始
 *
 * 用法：在本地项目里 `/// <reference path="./ei.d.ts" />`，或放进 tsconfig 的 include。
 */

/** 可 JSON 序列化的值（不含函数、undefined、循环引用） */
type EIJson = string | number | boolean | null | EIJson[] | { [key: string]: EIJson }

/** 所有 reject 的 Error 都带 `code`，值是下列之一 */
type EIErrorCode =
  // 写入 / 读取
  | 'INVALID_PATH' // 路径为空、原型污染键或内部保留键
  | 'DISABLED' // 编辑态禁用交互时写入
  | 'INVALID_VALUE' // 值不能 JSON 序列化
  | 'VALUE_TOO_LARGE' // JSON 长度 > 2048
  | 'VALUE_TOO_DEEP' // 嵌套 > 5 层
  | 'TOO_MANY_PATHS' // 批量写入超过 16 个路径
  | 'EMPTY_TABLE' // 写入全空行数组（会抹掉表格列结构）；清空请写 []
  | 'QUOTA_EXCEEDED' // 本小时额度用完
  | 'RESERVED_PATH' // 模板引用了内部保留键
  | 'PARSE_ERROR'
  | 'LOAD_DATA_ERROR'
  // 通用
  | 'RATE_LIMITED'
  | 'UNAVAILABLE_HERE' // 当前环境（回放、观众、教程、预设等）不提供该能力
  | 'TIMEOUT'
  | 'FAILED'
  // 界面调用
  | 'NO_BOUND_BOT'
  | 'BOT_NOT_IN_ROOM'
  | 'BOT_NOT_ALLOWED'
  | 'NOT_OPERATOR'
  | 'PAYLOAD_TOO_LARGE'
  // 本人代办·上传
  | 'NO_PERMISSION'
  | 'BUSY'
  | 'DENIED'
  | 'UNSUPPORTED_TYPE'
  | 'LEVEL_REQUIRED'
  | 'QUOTA_FULL'
  | 'ROOM_FULL'
  // 只读资源
  | 'INVALID_SRC'
  | 'TOO_LARGE'
  | 'EXTERNAL_NOT_PERMITTED' // 版本没有外链许可时请求外链资源
  | 'INVALID_MODEL' // EI.loadModel：读到了文件但不是能解析的 GLB
  // EI.use
  | 'NOT_DECLARED' // 别名没有在节点的依赖里声明
  | 'NO_EXPORT' // 被引用的版本不存在或没有导出块；不带参数调用时是本页没有导出块
  | 'BLOCKED' // 被引用的版本已被管理员停用
  | 'INVALID_SCRIPT' // 导出块执行时抛错（语法错误或它自己抛出）
  // EI.st
  | 'CHAR_NOT_FOUND' // 观看者可见的角色里没有这个展示名
  | 'FORBIDDEN' // 玩家只能改自己操控的角色

/** `EI.gesture` 回调参数；坐标是元素自身的布局像素 */
interface EIGestureInfo {
  x: number
  y: number
  /** 本次移动量（onDrag） */
  dx: number
  dy: number
  button: number
  /** 当前按下的指针数 */
  touches: number
  pointerType: string
  shiftKey: boolean
  altKey: boolean
  /** Ctrl 或 Cmd */
  ctrlKey: boolean
  event: PointerEvent | WheelEvent
  /** 仅 onZoom：本次缩放倍率（> 1 放大） */
  scale?: number
  /** 仅 onZoom：来自滚轮 */
  wheel?: boolean
}

interface EIGestureHandlers {
  onStart?: (g: EIGestureInfo) => void
  onTap?: (g: EIGestureInfo) => void
  onDrag?: (g: EIGestureInfo) => void
  onLongPress?: (g: EIGestureInfo) => void
  /** 滚轮与双指捏合统一 */
  onZoom?: (g: EIGestureInfo) => void
  onHover?: (g: EIGestureInfo) => void
  onEnd?: (g: EIGestureInfo) => void
}

type EIEase = (t: number) => number

/** 可设种子的随机数：同一种子在所有客户端给出同一序列 */
interface EIRng {
  (): number
  range(min: number, max: number): number
  /** 含两端 */
  int(min: number, max: number): number
  pick<T>(list: T[]): T
}

/** 柏林噪声，返回约 -1..1；y / z 省略即低维 */
interface EINoise {
  (x: number, y?: number, z?: number): number
  seeded(seed: string | number): EINoise
}

interface EIViewport {
  w: number
  h: number
  /** 视口相对设计尺寸的缩放（未设设计尺寸时为 1）；同时写到 CSS 变量 `--ei-fit` */
  fit: number
  /**
   * 实际显示比例：节点里的 1 个 CSS 像素在屏幕上占多少个 CSS 像素。
   * 节点会被画布整体缩放显示（手机上常只有 0.2～0.4）；变化时 `EI.onResize` 的回调会再跑一次。
   * 不超过 1，且是分档的近似值（略大于实际比例、停稳约一秒后才更新），只用来定渲染精度，不要拿来换算坐标
   */
  scale: number
  /**
   * 按实际显示大小该用的渲染像素比：设备像素比 × `scale`，不超过设备像素比、不低于 0.5。
   * 节点里的 `window.devicePixelRatio` 已被平台改写成同一个值，两者任用其一；
   * 它会随显示比例变（缩放画布、手机进出全屏），要在 `EI.onResize` 或 `resize` 监听里重读，不要只在启动时读一次
   */
  dpr: number
}

interface EIError extends Error {
  code: EIErrorCode
}

type EIScope = 'scope' | 'db'

interface EIPointer {
  /** iframe 内坐标 */
  x: number
  y: number
  inside: boolean
  /** 父页面下层元素原本的光标类型 */
  cursor: string
}

interface EIUploadResult {
  /** 素材 id */
  id: string
  /** `echois-xxx`：可直接作为 img / audio / video / source 的 src，或写进变量 */
  src: string
  /** 传了 addToRoom 时：是否已添加到房间 */
  added?: boolean
  room?: { uuid: string, name: string }
  /** added 为 false 时的原因（错误码） */
  reason?: string
}

interface EIApi {
  /**
   * API 版本，整数。新增能力时加一；用于能力探测：`if ((EI.version || 0) >= 2) …`。
   * 版本 1 = 本文件首次发布时的全部成员。
   * 版本 2 = 加 `st`、`loadFont`、`use`（引用别的作品的导出块）；`assign` 可一次写多个路径。
   */
  readonly version: number

  /** 已注入的预置库版本，如 `{ three: '0.187.0' }`；未使用时为空对象 */
  readonly libs: { three?: string }

  // ===== 就绪 =====

  /** 沙盒数据到达后 resolve。依赖快照的代码必须在其后执行 */
  readonly ready: Promise<void>
  /** 回调形式的 ready；已就绪时立即调用 */
  onReady(fn: () => void): void

  // ===== 快照（onReady 后可用） =====

  /** 本沙盒变量（「变量.」命名空间）的初始快照；之后的变化只经 subscribe 推送 */
  localVariables: Record<string, any>
  /** 全局变量（「全局.」命名空间）的初始快照 */
  globalVariables: Record<string, any>
  /** 打开节点时观看者可见角色的展示名；持续跟踪请订阅 `角色.玩家` */
  now: { all: string[], players: string[], npcs: string[] }
  /**
   * 本机观看者：玩家是他此刻选来发言的那张角色卡的展示名（设了假名就是假名，与 `EI.now`、`EI.st`、
   * `<character>`、`角色.<名>` 用的名字一致），主持人恒为 `'GM'`（扮演 NPC 时也是）。
   * 一人操控多张卡的玩家在发言栏换了角色，这里跟着变；要在变化时重绘请订阅 `当前.观看者`。
   * 每个客户端各自运行一份代码：定时器 / 订阅回调里自动写共享数据，必须用 `if (EI.me === 'GM')` 守卫。
   */
  me: string
  /** 等于 `EI.me === 'GM'`，onReady 后有效 */
  isGM: boolean
  /** 随宿主主题更新 */
  theme: 'light' | 'dark'
  /** 节点关联规则后已加载的数据文件名；元数据到达后更新 */
  dataFiles: string[]

  // ===== 持久变量 =====

  /**
   * 写变量（落库、全员广播）。约每 2 秒 1 次，可短时连发 2 次；每小时恢复 300 次额度，最多攒 300 次。
   * 超出即 RATE_LIMITED，不排队。单值 JSON ≤ 2048 字符、嵌套 ≤ 5 层。只写最终结果，通信用 emit。
   *
   * 多人会同时写的表格请按单元格写（`'棋子.乙.位置'`，行用首列的值或从 1 开始的行号指定）：
   * 不同单元格的并发写入由平台合并，整张表写回则会用自己手里的旧行盖掉别人刚改的行。
   * 删掉表格的一行：把这一行写成 null（`'棋子.乙'`）。这一行已经不在时照常成功，不报错。
   * 玩家要能写本沙盒的变量，沙盒的操作者名单里得有他（主持人与助手始终可写）。
   * @throws {EIError} INVALID_PATH | DISABLED | INVALID_VALUE | VALUE_TOO_LARGE | VALUE_TOO_DEEP | EMPTY_TABLE | RATE_LIMITED | QUOTA_EXCEEDED
   * @example await EI.assign('计数器', 5)
   * @example await EI.assign('今日任务', ['调查钟楼'], 'db')
   * @example await EI.assign('角色.张三.心情', '疲惫')
   * @example await EI.assign('棋子.乙', null) // 删掉首列为「乙」的那一行
   */
  assign(path: string, value: EIJson, scope?: EIScope): Promise<void>
  /**
   * 一次写多个路径（最多 16 个）：整批只算一次限流与额度，同步成一次改动。
   * 先整批校验，任何一个路径或值不合法就全部不写，error.path 是出问题的那个路径。
   * 校验按写入前的数据做：同一批里后一个路径不能依赖前一个路径新建出来的父级；
   * 同一批也不能同时写一个路径和它的上级路径（如 `'表'` 与 `'表.1.列'`），会得到 INVALID_PATH。
   * @throws {EIError} 同上，另有 TOO_MANY_PATHS
   * @example await EI.assign({ '棋子.乙.位置': '4,7', '棋子.乙.已走': 3, '状态.轮到': '丙' })
   */
  assign(values: Record<string, EIJson>, scope?: EIScope): Promise<void>
  /**
   * 读最新值。
   * @throws {EIError} INVALID_PATH
   */
  read(path: string, scope?: EIScope): Promise<any>
  /**
   * 订阅路径变化（只在值变化时回调；初值用快照或 read）。每节点最多 32 组 scope + path。
   * 可订阅预设变量：`角色.X.hp`、`当前.频道`、`当前.观看者`、`角色.玩家`。
   * @returns 取消订阅函数
   */
  subscribe(path: string, cb: (value: any) => void, scope?: EIScope): () => void
  /**
   * 解析含 `${…}` 的模板，支持全部预设变量与自定义变量。
   * @throws {EIError} RESERVED_PATH | PARSE_ERROR
   * @example await EI.parse('${骰子.2d6+3}')
   */
  parse(template: string): Promise<any>

  // ===== 瞬时事件（不落库、不进回放、迟到者收不到） =====

  /**
   * 默认 scope 'node'：发给同一沙盒内同 uuid 节点在其他客户端的实例；'sandbox'：同一沙盒内所有代码节点。
   * 每客户端每节点 10 条/秒；整条信号 ≤ 1KB；超限静默丢弃。发送者自己收不到。
   */
  emit(event: string, payload?: EIJson, opts?: { scope?: 'node' | 'sandbox' }): void
  /**
   * `meta.fromId` 是服务器认证的发送者账号身份，不要用 payload 自报身份做权限判断。
   * @returns 取消订阅函数
   */
  on(event: string, cb: (payload: EIJson, meta: { fromId: string, nodeId: string, sandboxId: string }) => void): () => void

  // ===== 聊天与提示 =====

  /** 以观看者身份发到当前频道（GM 端可发斜杠舞台指令）。约每秒 1 次，每小时 300 次额度；超限静默丢弃 */
  msg(text: string): void
  /**
   * 按展示名改一张角色卡的属性，写法同聊天里的 `.st`（`'hp-5'`、`'hp=12 ac=15'`），聊天里会出现同样的属性变更提示。
   * 主持人 / 助手可改任何可见角色，玩家只能改自己操控的角色。与 `msg` 共用限流和额度。
   * 失败时 reject：`CHAR_NOT_FOUND` / `FORBIDDEN` / `INVALID_VALUE` / `RATE_LIMITED` / `QUOTA_EXCEEDED` / `DISABLED`
   */
  st(name: string, text: string): Promise<void>
  /** 本机提示。约每秒 1 次，可连发 3 次；超限静默丢弃 */
  toast(text: string): void

  // ===== 外部后端 =====

  /**
   * 界面调用：把请求发给节点属性里绑定的 Bot。payload JSON ≤ 16KB；附件 ≤ 4 个、单个 ≤ 10MB。
   * 只有 GM、助手和沙盒操作者能调用。15 分钟没有完成的回复即 TIMEOUT。
   * @returns Bot 标记完成的那次回复
   * @throws {EIError} NO_BOUND_BOT | BOT_NOT_IN_ROOM | BOT_NOT_ALLOWED | NOT_OPERATOR | UNAVAILABLE_HERE | RATE_LIMITED | PAYLOAD_TOO_LARGE | TIMEOUT | FAILED
   */
  call(action: string, payload?: EIJson, opts?: { onProgress?: (data: EIJson) => void, files?: Blob[] }): Promise<EIJson>

  // ===== 本人代办（每次由观看者在宿主确认框里放行） =====

  /**
   * 存进观看者本人的私密素材库；GM / 助手可同时添加到房间。只给作品版本里的代码节点。
   * 1–4 个文件、单个 ≤ 10MB。不要在循环或定时器里调用。
   * @throws {EIError} UNAVAILABLE_HERE | NO_PERMISSION | BUSY | DENIED | UNSUPPORTED_TYPE | LEVEL_REQUIRED | PAYLOAD_TOO_LARGE | QUOTA_FULL | ROOM_FULL | FAILED
   */
  upload(files: Blob | Blob[], opts: {
    /** models = 3D库（只收 GLB，不能 addToRoom）；GLB 也可进 materials（线索，需站点开启 3D 线索） */
    cate: 'scenes' | 'npcs' | 'materials' | 'bgms' | 'masks' | 'models'
    title?: string
    addToRoom?: boolean
    name?: string
  }): Promise<EIUploadResult[]>

  // ===== 只读资源 =====

  /**
   * 由宿主代为读取二进制资源（GLB 模型、贴图、音频等）。只给作品版本里的代码节点。
   * src 收 `echois-文件名`（站内素材）；带 CORS 许可的 https 外链需要版本有外链许可。
   * 单个 ≤ 32MB、30 秒超时、每实例 4 次/秒（突发 24）。
   * @throws {EIError} INVALID_SRC | EXTERNAL_NOT_PERMITTED | TOO_LARGE | TIMEOUT | RATE_LIMITED | UNAVAILABLE_HERE | FAILED
   */
  loadAsset(src: string): Promise<ArrayBuffer>
  /**
   * 用 EI.loadAsset 读取 GLB 并交给 GLTFLoader 解析，返回 GLTFLoader 的结果（`{ scene, animations, … }`）。
   * 代码里出现 `loadModel` 时平台会注入 three 与扩展。
   * @throws {EIError} 同 loadAsset，另有 INVALID_MODEL
   */
  loadModel(src: string): Promise<any>
  /**
   * 引用别的作品提供的代码。先在本节点的依赖里声明「别名 → 作品 id + 版本号」，再按别名取：
   * 平台读出那个版本的导出块（`<script type="ei/export">`），把正文当作函数体在本页执行，resolve 它 `return` 的值。
   * 正文里能直接用 `EI`、`THREE` 等全局。同一个别名只读取、执行一次。
   * 不带参数 = 本页自己的导出块（提供方用它做演示，和别人拿到的是同一份东西）。
   * 被引用的版本一经引用即冻结，内容不会再变；它的代码对所有使用者可读，别往里放秘密。只给作品版本。
   * @throws {EIError} NOT_DECLARED | NO_EXPORT | BLOCKED | INVALID_SCRIPT | UNAVAILABLE_HERE | RATE_LIMITED | FAILED
   * @example const engine = await EI.use('ember')
   */
  use(alias?: string): Promise<any>
  /**
   * 载入一款平台内置字体（节点编辑器字体下拉里的那些），resolve 它的 font-family 写法（已带引号）。
   * name 用字体的显示名，如像素字体 `'全小素'`（8px 点阵）、`'WenQuanYi_Bitmap_Song_13px'`（13px 点阵宋体），或 `'程荣光刻楷'`、`'朱雀仿宋'` 等。
   * 字体是分包的：只下载页面上实际用到的字。画进 canvas 之前要等字到位：`await document.fonts.load('16px ' + family, '要画的字')`。
   * 同一个名字只载入一次。任何代码节点都能用（不限作品版本）。
   * @throws {EIError} INVALID_SRC（没有这款字体）/ RATE_LIMITED / TIMEOUT / FAILED
   * @example const pixel = await EI.loadFont('全小素'); document.body.style.fontFamily = pixel + ', monospace'
   */
  loadFont(name: string): Promise<string>
  /**
   * 加载节点关联规则里的数据文件，返回解析后的 JSON。
   * @throws {EIError} LOAD_DATA_ERROR，或名称不存在时的错误
   */
  loadData(name: string): Promise<any>

  // ===== 布局与输入 =====

  /** 调整设计尺寸（等价 `<meta name="ei-design-size" content="WxH">`），宽高 0 < x ≤ 32768 */
  setDesignSize(width: number, height: number): void
  /**
   * 节点开「点击穿透」时由宿主转发鼠标位置。
   * @returns 取消订阅函数
   */
  onPointer(cb: (p: EIPointer) => void, opts?: { hideCursor?: boolean }): () => void
  /** 当前视口尺寸，随 resize 更新 */
  viewport: EIViewport
  /**
   * 订阅视口变化；订阅时立即回调一次。
   * @returns 取消订阅函数
   */
  onResize(cb: (v: EIViewport) => void): () => void
  /** 节点是否可见（滚出视口、被隐藏或标签页切走时为 false，期间 requestAnimationFrame 暂停） */
  visible: boolean
  /** @returns 取消订阅函数 */
  onVisible(cb: (visible: boolean) => void): () => void
  /**
   * 点 / 拖 / 长按 / 缩放 / 悬停。会把元素的 touch-action 设为 none。
   * @returns 解除绑定函数（恢复 touch-action）
   */
  gesture(el: Element, handlers: EIGestureHandlers): () => void

  // ===== 作者工具 =====

  /**
   * 一次声明多个变量：初值与后续变化都进同一个回调（同一轮变化合并成一次）。
   * spec 的值可以是路径字符串，或 `{ path, scope, parse, default }`。
   * @returns 实时更新的状态对象
   */
  bind<K extends string>(
    spec: Record<K, string | { path?: string, scope?: EIScope, parse?: (raw: any) => any, default?: any }>,
    onChange?: (state: Record<K, any>, changed: K[]) => void,
  ): Record<K, any>
  /**
   * 补间：每帧调用 step(k, t)，k 为缓动后的 0→1，t 为线性进度。
   * ease 可传函数或 EI.ease 的键名，默认 inOut。
   * @returns 跑完 resolve true、被 stop() 中断 resolve false
   */
  tween(ms: number, step: (k: number, t: number) => void, ease?: EIEase | 'linear' | 'in' | 'out' | 'inOut' | 'back' | 'elastic' | 'bounce'): Promise<boolean> & { stop(): void }
  readonly ease: { linear: EIEase, in: EIEase, out: EIEase, inOut: EIEase, back: EIEase, elastic: EIEase, bounce: EIEase }
  /** 不传种子时用随机种子 */
  rng(seed?: string | number): EIRng
  /** 种子为 0 的噪声；其他种子用 `EI.noise.seeded(seed)` */
  readonly noise: EINoise
}

declare const EI: EIApi

interface Window {
  EI: EIApi
}
