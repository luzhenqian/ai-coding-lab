---
status: completed
domain: publishing
last_verified: 2026-12-14
aliases: [BLOG-017, 试读, 已完成, 验收]
related_files:
  - src/policy.ts
  - src/views.ts
  - tests/visibility.test.ts
  - tests/discovery.test.ts
---
# BLOG-017 · 链接阅读交付记录

**状态**　本地演示版本已验收。需求见 [BLOG-017](../../project/features/link-reading.md)。没有上线或迁移真实用户内容。

## 变更清单

- [x] 把「直接阅读」与「可公开发现」拆开。只在[策略层](../../../src/policy.ts)决定资格。
- [x] 让历史地址遵守阅读资格，试读页保留转发提示和索引提示。
- [x] 从共享标签计数、推荐、站内搜索、RSS、站点地图排除试读信，专属标签作为纯文字展示。
- [x] 留下单集合对照，更新[新决策](../../project/decisions/0003-two-sets.md)，标记[旧决策](../../project/decisions/0002-single-set.md)已经失效。

## 本次验证

`node --test tests/visibility.test.ts` 从 3 通过、3 失败变为 6 通过。`npm test` 当时运行 22 项，全部通过。之后接入局部说明文件时，又新增了 [P07](../../kb/troubleshooting/instructions-as-posts.md)，当前全套是 23 项。`npm run replay` 对同一个试读样本，旧策略 9 处检出、现行策略 0 处检出。

另从本地首页遍历所有可达锚点，访问了 17 个不同路径，其中包括 RSS。站点地图中的 16 个页面地址均能从首页到达。XML 解析得到 6 个 RSS 条目。这个检查只针对演示时钟的原始样本。

## 剩余风险

外部转发、站外缓存和身份授权不在此次需求内。下一次扩展发布入口时，沿用[负例设计](../../kb/patterns/negative-probes.md)，不要复用已经归档的旧判断。
