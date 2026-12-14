---
status: active
domain: feeds
last_verified: 2026-12-14
aliases: [BLOG-018, 按标签订阅, RSS, tag feed, 下一步]
related_files:
  - src/router.ts
  - src/views.ts
  - scripts/cases.ts
  - tests/discovery.test.ts
---
# BLOG-018 · 接手按标签订阅

**进度**　已核对现状，尚未编写功能代码。此页是下一次独立开发任务的交接。博客当前可用的全站订阅保持不变。

## 要实现的体验

一位只想读随笔的读者在「随笔」标签页找到专属订阅入口。把订阅地址加入阅读器后，只收到自己选中的公开文章。没有公开文章的标签不生成订阅源。

## 已知约束

先看[调查结果](../../notes/active/018-probe.md)和[现行分发规则](../../project/domains/discovery.md)。新路径沿用 `/tag/{编码后的标签}/rss.xml`。先从 `listed` 精确选标签，再对结果取最新 20 篇。反过来会丢掉全站前 20 篇之外的相关文章。不能把标签输入交给模糊搜索。

## 下一步从一条失败测试开始

在 [discovery.test.ts](../../../tests/discovery.test.ts) 增加 D10。对 `/tag/随笔/rss.xml` 断言 200、RSS 类型、仅一个 item，且其链接以 `/p/rain-break` 结束。现在请求为 404。先看到它失败，再改[路由](../../../src/router.ts)和[视图](../../../src/views.ts)。

## 验收清单

- [ ] 共享标签仅收录公开随笔，`/tag/纸船试读/rss.xml` 和不存在的标签均为 404。
- [ ] 先筛标签再截断，构造一个位置在全站第 21 的唯一匹配项验证。
- [ ] 测试一次编码的中文、C#、C++、坏编码、空标签和 HEAD 请求。
- [ ] 标签页出现可复制的订阅地址，原有全站 RSS、站点地图和详情页不变。
- [ ] 为新入口增加负例。若扩充 [probes](../../../scripts/cases.ts)，同步记录回放入口数，保留原有九入口历史结论。

## 做完之后

运行 `npm run vault:sync` 与 `npm run verify`。更新分发契约、路由说明、排查方法与首页导航，把本计划标记完成并移入 `plans/completed/`，修正所有引用，归档本次调查。避免趁机改变 [guid 方案](../tech-debt/feed-guid.md)，它是独立决策。
