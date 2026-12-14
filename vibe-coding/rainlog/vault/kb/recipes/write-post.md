---
status: active
domain: editorial
last_verified: 2026-12-14
aliases: [新增文章, 发文, 预览, 原稿, 草稿]
related_files:
  - posts/06-rain.md
  - src/posts.ts
---
# 从一份草稿到第一篇公开文章

以下步骤用于本地博客。交付包里的九篇样本同时充当演示数据。如果想保留可重复的基线，先复制整个工程，在副本里加稿。

## 写入原稿

新建 `posts/10-coffee.md`。文件内容可以直接复制。选取的发布时间已早于演示时钟，便于只改变一个字段就看到效果。

```markdown
---
slug: coffee-log
title: 咖啡凉之前，我删掉了一个开关
summary: 记录一次把配置收回到函数参数的重构。
tags: 工程笔记,随笔
state: draft
visibility: public
publishAt: 2026-12-14T09:00:00+08:00
---
昨晚我打算给测试环境再加一个布尔开关。今天早上我把时钟作为参数传入，测试里就能直接指定时间。

## 验证方式

让同一组输入分别越过发布前后一毫秒。
```

## 每次只改一项

| 修改后重启 `npm run demo` | `/p/coffee-log` | `/search?q=咖啡` |
| --- | --- | --- |
| 原样保存 | 404 | 未命中 |
| 把 `draft` 改成 `ready` | 200 | 1 篇 |
| 把 `public` 改成 `unlisted` | 200 | 未命中 |
| 把日期改为 12 月 15 日 | 404 | 未命中 |

这张表用于本地演练，实际传阅前请先选好分发方式。不要先公开再切换到仅链接，已被订阅器取走的内容不会自动撤回。

## 保留或清理

如果只做实验，删除自己创建的 `10-coffee.md`，重新运行 `npm run verify`。若保留新稿，先检查结果与日期，再调整[固定样本测试 D01](../../../tests/discovery.test.ts)及[清单说明](../../references/fixtures.md)，运行 `npm run vault:sync`。固定样本断言变化需要你主动确认，常规写作项目可另设独立的测试资料目录。

[字段约束](../../project/domains/front-matter.md) · [一个真实样本](../../../posts/06-rain.md)
