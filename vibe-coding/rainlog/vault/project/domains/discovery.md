---
status: active
domain: discovery
last_verified: 2026-12-14
aliases: [RSS, 标签, 站内搜索, 搜不到, 推荐, sitemap, search, related, tagCounts]
related_files:
  - src/discovery.ts
  - src/views.ts
  - src/router.ts
  - tests/discovery.test.ts
---
# 文章怎样进入搜索、标签和订阅

所有公开入口先取得[可发现清单](visibility.md)。后续过滤可以缩小结果，不能从完整原稿里补回文章。下面只列每个入口自己的规则。

## 读者浏览

| 入口 | 返回内容 | 没有命中时 |
| --- | --- | --- |
| `/` | 第一篇作为头条，余下保持时间顺序 | 空列表 200 |
| `/archive` | 按东八区月份分组，组内时间倒序 | 保留栏目标题 |
| `/tags` | 精确标签及公开篇数，按首次出现顺序 | 空标签集 200 |
| `/tag/随笔` | 精确匹配，区分大小写 | 404 |
| `/search?q=关键词` | 词间 AND，标题、摘要、标签三者合并检索 | 无命中 200，空查询列出公开文章 |
| 详情页「接着读」 | 至少共享一个标签，排除本篇，沿用原顺序，最多两篇 | 不展示推荐区 |

## 搜索容易误判的地方

[search](../../../src/discovery.ts) 对查询和候选文本都做 NFKC、小写化和空白归一化。查询 `ＡＩ 工程` 能跨标题与标签命中第一篇。只有正文提到「搜索框旁边」，搜这个词不会命中。没有全文检索、中文分词、同义词或相关度排序。若要新增其中一项，先补对应的反例。

## 两个机器入口

[RSS](../../../src/views.ts) 取最新 20 篇，输出正名绝对链接、标题、摘要和 GMT 时间。`guid` 当前也使用正名链接，改名后有[重复订阅风险](../../plans/tech-debt/feed-guid.md)。

站点地图列出首页、归档、标签总览、各公开标签页和全部公开文章正名。排除搜索、别名、试读专属标签、RSS 自己及站点地图自己。演示快照共 16 个地址，分别来自 3 个基础页面、7 个标签和 6 篇公开文章。

[验证 D01–D09](../../../tests/discovery.test.ts) · [缺文排查](../../kb/troubleshooting/missing-item.md) · [下一项标签订阅需求](../../plans/active/018-tag-feed.md)
