# 雨间 Rainlog

《Agent 时代的项目目录应该如何组织？》配套示例。雨间是一个可以在本地运行的中文技术博客，代码、测试和项目知识库放在一起。文中的人物和业务事件均为虚构。

**一封只想给朋友看的信，为什么出现在所有人的 RSS 里？** 试着让一个没有聊天记录的 Agent 接手这个问题。它能否找到“凭链接可读”和“允许公开分发”的区别，再用测试证明自己的判断？

[知识地图](vault/index.md) · [新会话接手练习](vault/kb/recipes/fresh-session.md) · [九个入口的回放结果](vault/generated/observations.md)

**项目快照**　28 篇 Vault 文档，9 份博客原稿，23 项自动测试。首次阅读建议把 [发布约定](vault/project/domains/visibility.md)、[历史实验](vault/notes/experiments/017-baseline.md)和 [P07 故障记录](vault/kb/troubleshooting/instructions-as-posts.md)放在一起对照。

## 五分钟看懂这个项目

1. 打开 [vault/index.md](vault/index.md)。从一封只想给朋友读的信开始，沿着需求、规则、决策、实验和测试读下去。
2. 在这个文件所在目录启动博客。在浏览器打开 [雨间首页](http://127.0.0.1:4173/)。
3. 打开[试读信旧地址](http://127.0.0.1:4173/p/letter-v1)，它能跳转到正文。回到首页搜索「纸船」，找不到它。再看[公开随笔](http://127.0.0.1:4173/tag/%E9%9A%8F%E7%AC%94)、[RSS](http://127.0.0.1:4173/rss.xml) 和[站点地图](http://127.0.0.1:4173/sitemap.xml)。
4. 另开终端，在同一目录运行 `npm run replay`，比较九个入口的历史逻辑与当前结果。
5. 把整个目录交给一次新会话，只给它[接手练习](vault/kb/recipes/fresh-session.md)中的任务，观察它能否沿着规则找到相关测试。

## 本地启动

安装 **Node.js 24** 即可。直接运行 TypeScript，无需安装第三方依赖、配置数据库或申请 API Key。

```sh
git clone https://github.com/luzhenqian/ai-coding-lab.git
cd ai-coding-lab/vibe-coding/rainlog
node -v
npm run demo
```

已有仓库副本时，直接进入 `vibe-coding/rainlog/`，从 `npm run demo` 开始。用编程助手做接手练习时，也把这个目录作为工作区打开。

演示时钟为北京时间 2026 年 12 月 14 日 10:00。默认只监听 `127.0.0.1:4173`。按 Ctrl+C 停止。端口冲突时可在 macOS 上使用 `PORT=4200 npm run demo`，对应调整浏览器地址。修改原稿后重新启动。

| 命令 | 用途 |
| --- | --- |
| `npm start` | 按系统时钟运行，预约文章到时可见 |
| `npm test` | 运行领域、正文、分发、别名和 HTTP 测试 |
| `npm run replay` | 在相同输入上比较单集合与双集合 |
| `npm run find -- 仅链接 snapshot` | 检索当前规则，最多六条候选 |
| `npm run find -- --history 单集合` | 追溯旧决策和已完成的实验 |
| `npm run vault:sync` | 更新两份自动生成的文档并检查链接 |
| `npm run vault:check` | 只读检查链接、目录可达性、重复标题和快照 |
| `npm run verify` | 依次执行测试、知识检查与故障回放 |

## 一次修复，留下哪些知识

| 接手时的问题 | 从哪里找到答案 |
| --- | --- |
| 试读信应该在哪里出现？ | [现行规则](vault/project/domains/visibility.md)列出文章状态、发布时间和分发范围的组合 |
| 为什么详情和 RSS 要用两组文章？ | [决策记录](vault/project/decisions/0003-two-sets.md)解释取舍，[策略函数](src/policy.ts)实现判断 |
| 旧方案具体错在哪？ | [实验记录](vault/notes/experiments/017-baseline.md)保留复现条件，`npm run replay` 在同一组样本上对照两个版本 |
| 下次增加入口，怎么避免重犯？ | [测试方法](vault/kb/patterns/negative-probes.md)和[回归用例](tests/visibility.test.ts)说明如何验证试读信隐藏、正常文章仍可见 |
| 下一位接手者从哪里开始？ | [标签订阅计划](vault/plans/active/018-tag-feed.md)列出尚未实现的任务和验收条件 |

运行 `npm run verify` 时，预期 23 项测试通过，文档检查通过，九个公开入口中检出试读信标记的数量从 9 降到 0。知道地址的人仍可以打开这封信。

## 怎样继续开发

- [AGENTS.md](AGENTS.md) 是共享开发入口。[CLAUDE.md](CLAUDE.md) 引用它。`src/` 和 `posts/` 各有局部约定。
- 直接在编辑器里打开整个目录，正文链接能跳到[源码](src/policy.ts)和[回归测试](tests/visibility.test.ts)。如使用 Obsidian，请打开项目根目录，保留文档到代码的相对路径。
- [内容样本](vault/references/fixtures.md)包含未到点和仅链接样本。它们都是虚构内容。请勿直接把整个目录作为静态网站根目录对外发布。
- [下一项任务](vault/plans/active/018-tag-feed.md)可以在副本中接着实现。[维护规则](vault/project/conventions/maintenance.md)解释哪些内容需要一起改变。

## 有意保留的边界

本项目侧重单作者、少量文章和可复现的知识交接。没有账号后台、数据库、热更新、私密分享、全文搜索或生产部署配置。正文支持的语法见[原稿约定](vault/project/domains/front-matter.md)。固定样本参与测试，开始写自己的博客前请先按[撰稿流程](vault/kb/recipes/write-post.md)隔离演示数据。
