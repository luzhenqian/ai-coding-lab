---
status: active
domain: project
last_verified: 2026-12-14
aliases: [Rainlog, 雨间, 单人博客, 启动]
related_files:
  - package.json
  - src/server.ts
  - src/config.ts
---
# 第一天接手雨间

**读者**想浏览技术手记，通过标签找同类文章，或者只用订阅器阅读。**作者**用 Markdown 写作，会改标题、预约发布日期，也会先发一篇链接给朋友试读。

这是一套模拟产品的可运行实现。人物、信件和工单为演示而设。测试、回放和链接检查都可在本地复现。

## 跑起来

需要 Node.js 24。解压后在包含 [package.json](../../package.json) 的目录里执行以下命令。没有第三方运行时依赖。

```sh
npm run demo
```

打开 `http://127.0.0.1:4173/`。演示时钟固定于北京时间 2026 年 12 月 14 日 10 时。九份原稿里，首页可见六篇，另有一封凭链接阅读的信、一篇待发布和一篇草稿。推荐访问 [样本清单](../references/fixtures.md) 中的路径，核对边界。

切换到 `npm start` 走真实时钟。没有后台发布进程，服务在请求时判断是否到点。编辑文件后须重启服务才能重读原稿。

## 读代码的顺序

| 位置 | 先弄清的问题 |
| --- | --- |
| [server.ts](../../src/server.ts) | 哪些内容在启动时一次性加载，时钟在哪里读取 |
| [posts.ts](../../src/posts.ts) | 哪些格式错误会阻止启动 |
| [policy.ts](../../src/policy.ts) | 什么文章能被读，什么文章能被发现 |
| [router.ts](../../src/router.ts) | 每个 HTTP 入口选哪个集合 |
| [views.ts](../../src/views.ts) | 哪些信息会出现在 HTML 与 XML 里 |

## 产品边界

本版只有一个受信任作者、本地文件和一个进程。没有账户、后台编辑器、评论、私密文件托管、CDN、邮件发送或线上部署。RSS 地址由本地服务提供。要用在公网，首先需要明确站点基址、内容部署方式和访问边界。

[为什么选择文件](decisions/0001-files.md) · [完整链路](architecture/request.md) · [下一项需求](../plans/active/018-tag-feed.md)
