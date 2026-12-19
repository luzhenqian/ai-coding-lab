# Coding Harness Lab

**一条用户消息，5 轮模型决策，10 次工具调用。中间的 41 个事件分别做了什么？**

这是《Coding Harness 原理解析》的配套实验。把 `getUser(id)` 的返回值从字符串改成对象，再看调用它的链接、缓存键和问候语有没有跟着改。你可以先回放一次完整修复，然后把项目规则拿掉，看哪条测试变红。

[下载单文件模拟器](https://github.com/luzhenqian/ai-coding-lab/raw/refs/heads/main/agent/coding-harness/playground/index.html) · [8 个实验](experiments/README.md) · [读源码](src/loop.ts) · [三张设计图](diagrams/README.md) · [接入模型](docs/07-live.md)

## 先动手，再看原理

**只想看过程**　打开 [playground/index.html](playground/index.html)，点击 GitHub 文件页右上角的 **Download raw file**，保存为 `index.html`，双击用新版浏览器打开。所有样式、脚本、13 条执行记录都在一个文件里。网页不访问模型，也不会在电脑上执行命令。

1. 选 **03 两万行日志**，停在第 2 轮。中间的模型上下文里有 `not ok 1`。
2. 切到 **末尾 100 行**。同一份失败日志，现在只剩进度信息。试着点「查看结局」。
3. 回到 **完整流程**。拖动进度条，比较左边的会话记录、中间的模型输入、右边的用户界面。点组件可以跳到它下一次工作的时刻。

**想运行源码**　准备 Node.js 24.12 或更高的 24.x 版本。教学版只用内置模块，无需安装 npm 包或配置密钥。已经下载仓库的读者从第二行开始。

```bash
git clone https://github.com/luzhenqian/ai-coding-lab.git
cd ai-coding-lab/agent/coding-harness
node cli.ts
node cli.ts all
npm test
```

基线先跑出 3/4，修改四个文件后变为 4/4。最后看到 `verified`，表示**当前工作副本**通过了这套测试。练习结束时副本会清理，终端保留改动对照。`node cli.ts all` 检查基线和八项实验是否符合各自预期，包括预期失败。

| 想做什么 | 在项目目录运行 |
| --- | --- |
| 用浏览器看离线模拟器 | `npm start` 后打开 [本地页面](http://127.0.0.1:4177/) |
| 直接比较两种日志策略 | `node cli.ts 03` 和 `node cli.ts 03 --tail` |
| 调整预算 | `node cli.ts 04 --budget 850` |
| 在命令行生成自己的回放 | `node cli.ts 00 --json > demo.trace.json`，在网页右上角导入 |
| 拿现有博客做实战 | `node cli.ts rainlog` |
| 接入支持流式工具调用的模型 | 按[配置说明](docs/07-live.md)设置环境变量，再运行 `node cli.ts --live` |
| 重新生成单文件网页 | `npm run build` |
| 跑完整回归和重建 | `npm run verify` |
| 可选的静态类型检查 | `npm ci --ignore-scripts` 后执行 `npm run check` |

## 六个组件各自负责什么

| 组件 | 从哪里读 | 建议先追踪的问题 |
| --- | --- | --- |
| Agent Loop | [loop.ts](src/loop.ts) | 为什么返回一句“完成了”仍可能得到 unverified？ |
| Model Provider | [provider.ts](src/provider.ts) | 四个并行请求分片交错时怎样拼回去？ |
| Context Manager | [context.ts](src/context.ts) | 哪些历史能压缩，哪些请求与结果必须一起保留？ |
| Tool System | [tools.ts](src/tools.ts) | 有哪些参数可以交给模型，执行函数留在哪里？ |
| Execution Environment | [runtime.ts](src/runtime.ts) | 审批通过后，怎样避免覆盖用户刚写的内容？ |
| Session Manager | [session.ts](src/session.ts) | 重开进程时，是重放记录，还是从检查点继续？ |

## 中文技术教程

1. [从零实现一个 Coding Harness](docs/01-start.md)
2. [Agent Loop 的设计与实现](docs/02-loop.md)
3. [上下文管理与 Token 优化](docs/03-context.md)
4. [Function Calling 的运行机制](docs/04-tools.md)
5. [沙箱、权限与文件安全](docs/05-runtime.md)
6. [SQLite 会话持久化与崩溃恢复](docs/06-session.md)
7. [如何接入真实的大模型](docs/07-live.md)
8. [如何开发自己的 Coding Agent](docs/08-extend.md)

## 实战加练 · 雨间 Rainlog

运行 `node cli.ts rainlog`。程序在临时目录还原[试读信误收录问题](../../vibe-coding/rainlog/vault/notes/experiments/017-baseline.md)。凭链接可以阅读的信，为什么也出现在 RSS 里？跟着[可见性约定](../../vibe-coding/rainlog/vault/project/domains/visibility.md)读到 [policy.ts](../../vibe-coding/rainlog/src/policy.ts)，检查原有 V01–V06 测试如何从 3 项通过变成 6 项通过。保留仓库的相对目录，Rainlog 源码无需改动。

## 使用边界

- **教学模式**用固定策略模拟模型决策。读写、运行 Node 测试和 SQLite 恢复均真实执行。网页只重放保存的事件。预设策略的表现不代表任何商业模型的能力。
- **真实模式**由模型选择工具和参数，任务范围限定在两个示例。执行器只接受练习约定的补丁、说明文件和固定测试命令。请勿把它直接接到不可信的项目上。临时目录不提供操作系统级隔离。
- **记录与隐私**　导出的 JSON 可能含代码、提示词和日志。导入功能只在本地解析。分享前请检查内容，不要把密钥或敏感数据提交到仓库。
- **运行结果**　单次任务通过或有意暂停返回 0，任务未验证或发生预期阻断返回 1，配置、协议等异常返回 2。批量验收在所有结果与预期相符时返回 0。

[返回 AI Coding Lab](../../README.md) · [提出问题或分享实验结果](https://github.com/luzhenqian/ai-coding-lab/issues)
