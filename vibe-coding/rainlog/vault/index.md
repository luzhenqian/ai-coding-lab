---
status: active
domain: navigation
last_verified: 2026-12-14
aliases: [雨间, Rainlog, 项目地图]
---
# 雨间博客 · 知识地图

雨间是一个用本地 Markdown 写作的单人技术博客。第一次接手，可以先看[项目概览](project/overview.md)，或沿着下面的案例走一遍。

## 从一封试读信开始

作者把链接发给了林。林能读到信，其他读者的订阅源里为什么也出现了它？

1. [读需求](project/features/link-reading.md)　确认转发、搜索和旧地址的预期。
2. [查现行规则](project/domains/visibility.md)　看哪些文章能打开，哪些能被列出来。
3. [看一次决策变更](project/decisions/0003-two-sets.md)　理解为什么详情和订阅不能共用一个集合。
4. [重放故障](notes/experiments/017-baseline.md)　对照修复前后九个入口的输出。
5. [核对结果](generated/observations.md)　从实测结果回到源码和断言。

## 按任务找入口

| 我现在要做什么 | 先读这页 | 接着看 |
| --- | --- | --- |
| 改发布、草稿或凭链接阅读 | [可见性](project/domains/visibility.md) | [回归测试](../tests/visibility.test.ts) |
| 新写一篇或修改现有文章 | [撰稿与预览](kb/recipes/write-post.md) | [文件约定](project/domains/front-matter.md) |
| 增加说明文件后启动失败 | [说明文件误读](kb/troubleshooting/instructions-as-posts.md) | [原稿读取器](../src/posts.ts) |
| 改地址或修旧书签 | [地址与别名](project/domains/addresses.md) | [订阅条目身份](plans/tech-debt/feed-guid.md) |
| 排查定时发布或归档错月 | [三个时间问题](project/domains/time.md) | [跨月复现](kb/troubleshooting/wrong-month.md) |
| 修改搜索、推荐、标签或 RSS | [公开分发](project/domains/discovery.md) | [订阅缺文排查](kb/troubleshooting/missing-item.md) |
| 继续上次开发 | [按标签订阅的交接](plans/active/018-tag-feed.md) | [接手练习](kb/recipes/fresh-session.md) |
| 了解架构或整理知识 | [请求路径](project/architecture/request.md) | [更新约定](project/conventions/maintenance.md) |

## 怎样少读一些

先选一行，跟到一篇规则和一个测试。需要理解取舍时再查决策，需要复现旧故障时才查过程。完整材料见[主题目录](generated/catalog.md)、[历史记录](archive/release-1.md)和[演示数据](references/fixtures.md)。
