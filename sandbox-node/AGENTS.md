# 回声岛代码节点项目

这是一个回声岛（echois.fun）代码节点作品。入口是 `index.html`，在房间里以隔离 iframe 运行，通过全局 `EI` 与房间通信。

- API 唯一真源：`ei.d.ts`（也在 https://echois.fun/doc/ei.d.ts ）；叙述版文档：https://echois.fun/doc/code-frame-ai-prompt.md
- 每个客户端各跑一份代码：定时器 / 订阅回调里自动写共享数据，必须 `if (EI.me === 'GM')` 守卫
- 不能发网络请求、不能用 localStorage；多文件与 npm 依赖由 `echois frame build` 打包成单个 HTML
- 站外图片 / 模型需要作品版本有「外链许可」（网页上申请）；优先把资源上传到素材库，用 `echois-文件名` 引用

## 命令（都支持 --json）

- `pnpm exec echois frame lint`：静态检查（规则编号 EI001… 稳定，可按编号查修复方法）；有 error 级问题时退出码为 1
- `pnpm exec echois frame build`：打包成单个 HTML，输出到 dist/index.html
- `pnpm exec echois frame push`：发布到作者本人的作品（新作品默认私密）
- `pnpm exec echois frame pull <作品 id>`：把云端作品拉到本目录

## 本模板的工作流程

- 新作品从 GitHub 的 Use this template 创建。保留模板仓库的空白入口和无绑定配置，作品代码与 CLI 写回的绑定放在派生仓库中。
- 使用 Node.js 22.12+ 和 pnpm install --frozen-lockfile。修改 src/App.vue 开发界面，修改 dev/fixture.ts 配置本地测试数据。接口以 ei.d.ts 为准，模拟范围见 README.md。
- 先运行 pnpm run lint，它会从源码重新生成 build/index.html 和 dist/index.html。需要发布作品时运行 pnpm run push；直接运行官方 CLI 只会读取上次生成的入口。
- 复用当前用户环境中的 ECHOIS_TOKEN，保持凭据仅用于回声岛作者接口。不要将令牌写入仓库、命令示例、日志或聊天。
