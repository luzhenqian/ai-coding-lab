---
status: active
domain: publishing
last_verified: 2026-12-14
aliases: [改名, slug, aliases, 旧链接, 308, 路径冲突]
related_files:
  - src/posts.ts
  - src/router.ts
  - tests/posts.test.ts
  - tests/discovery.test.ts
---
# 一篇文章只有一个当前地址

读者可能从收藏夹、旧信件或订阅条目回来。改标题通常只改 `title`。只在地址本身确实需要改变时才动 `slug`。

## 二次改名演练

[试读信原稿](../../../posts/07-letter.md) 现在使用三个名字。`letter-to-lin` 是当前短名，`letter-v1` 和 `letter-v2` 是历史别名。

| 请求 | 预期 |
| --- | --- |
| `/p/letter-v1` | 308，Location 为 `/p/letter-to-lin` |
| `/p/letter-v2` | 同样直接跳到当前地址 |
| `/p/letter-to-lin` | 200，页面 canonical 指向当前地址 |

如果再次改名，把前一个正名追加到 `aliases`。运行时查找同一份文章对象，不维护别名到别名的跳转链。旧地址的查询参数不会被带到新地址。

## 先判阅读资格，再做跳转

草稿和预约文章依旧预占所有名字，避免另一篇文章使用同一地址。它们尚不可读时，旧地址也要表现为 404，不能通过 Location 泄露未来正名。当前实现在 [route](../../../src/router.ts) 只搜索可读对象。

## 冲突如何处理

[validateCatalog](../../../src/posts.ts) 把全部正名和别名放入同一集合。相同短名被声明两次会报「路径冲突」，包括同一篇文章重复声明。不要靠文件读取顺序决定获胜者。

[测试 P04](../../../tests/posts.test.ts) · [测试 D06](../../../tests/discovery.test.ts) · [RSS 改名风险](../../plans/tech-debt/feed-guid.md)
