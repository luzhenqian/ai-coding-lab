---
status: active
domain: discovery
last_verified: 2026-12-14
aliases: [订阅缺文, RSS, 订阅器, 丢文章, 缓存, 排障]
related_files:
  - src/views.ts
  - src/config.ts
  - tests/discovery.test.ts
---
# 文章能打开，为什么 RSS 没有它

先取得原始 XML，再判断是站点未输出，还是阅读器未显示。这个流程可以避免误把预期的试读行为当故障修掉。

## 四步缩小范围

1. **确认地址。** 正名能否返回 200？若打开的是 308，先找 Location 指向的正名。RSS 不保留旧名。若正名也是 404，核对稿件状态、演示时钟和服务是否已重启。
2. **确认分发资格。** 能打开的试读信应排除。用 `/search?q=纸船` 与 `/tag/随笔` 交叉核验。只在订阅源找不到时才继续。
3. **比较候选顺序。** [rss](../../../src/views.ts) 只取最新 20 篇。站点地图中有正名且 RSS 中没有，并不自动表明异常。[测试 D05](../../../tests/discovery.test.ts) 用 24 条构造输入验证截断。
4. **看原始响应。** XML 已包含条目时，再核对阅读器使用的地址、上次刷新时间和 guid。没有取得客户端证据前，不要把重复或漏收归因给缓存。

## 一次本地对照

```sh
curl -fsS http://127.0.0.1:4173/rss.xml | grep '/p/small-index'
curl -fsS http://127.0.0.1:4173/rss.xml | grep '/p/letter-to-lin'
```

使用 `npm run demo` 的固定样本。第一行应命中，第二行应无匹配且 grep 退出 1。也可直接执行不依赖服务进程的 `npm run replay`。

若未公开文章意外出现，优先核查[集合的选择](../../project/domains/visibility.md)，然后运行[九个入口的对照](../../notes/experiments/017-baseline.md)。
