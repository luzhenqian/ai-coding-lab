---
status: accepted
domain: publishing
last_verified: 2026-12-14
aliases: [ADR-003, unlisted, 为什么, 仅链接, snapshot, 两个集合]
related_files:
  - src/policy.ts
  - scripts/cases.ts
  - tests/visibility.test.ts
---
# ADR 003 · 在分发前分开阅读与发现

**已采纳，取代 [ADR 002](0002-single-set.md)。** [BLOG-017](../features/link-reading.md) 引入了旧实现无法表示的读者行为。署名链接必须能打开，公开订阅不能借此发现信件。

## 两个看似省事的改法

**把信写成草稿。** 公开入口看不见了，朋友的链接也会变成 404，违背直达阅读要求。

**在首页和搜索页隐藏。** 页面看起来解决了，剩余入口仍会使用完整集合。仅检查标题甚至会漏掉标签总览里只出现一次的「纸船试读」。[基线实验](../../notes/experiments/017-baseline.md) 记录了九条可观察路径。

## 采纳的实现

[策略函数](../../../src/policy.ts) 先按就绪状态和同一个时刻求出可读文章，再按分发方式筛出可列举文章。路由按需把更小的集合传下去。用[状态组合测试 V05](../../../tests/visibility.test.ts) 固定两者之间的包含关系。

代价是多一次线性过滤。更值得关注的维护成本是新增入口时可能选错集合，因此每增加一个能列举内容的入口，都要增加一条负例，并且确认它还能列出一篇正常文章。

## 何时需要新决策

如果需求变成「只有登录后的指定收件人可以读」，链接可读这项前提就不成立。需要先定义身份、授权、撤销和缓存行为，再新增决策。不要把现有 `unlisted` 解释为私密权限。

[当前判断表](../domains/visibility.md) · [回放结果](../../generated/observations.md)
