---
status: proposed
domain: feeds
last_verified: 2026-12-14
aliases: [guid, RSS 改名, 重复订阅, 技术债]
related_files:
  - src/views.ts
  - posts/01-small-index.md
---
# 技术债 · 改短名会改变 RSS 条目标识

**观察已验证，方案未决定。** 当前 [rss](../../../src/views.ts) 将正名绝对地址同时用作 link 和 guid。正常浏览器的旧书签可以通过 308 跳转，订阅器如何识别这两个条目则是另一个问题。

## 最小证据

在内存中读取[同一篇文章](../../../posts/01-small-index.md)，仅将短名改成 `new-map`，把原名放入历史别名列表。固定相同标题、时间戳和服务地址，先后调用 `route('/rss.xml', …)`。

| 输入 | 实际 guid 后缀 |
| --- | --- |
| small-index | /p/small-index |
| new-map | /p/new-map |

已能证明标识字符串变化。部分客户端是否会重复展示需要实测。本示例没有在真实阅读器上验证，不能称为已发生的线上故障。

## 建议调查

在引入永久内容 ID 前，先评估已有条目的兼容性。若统一换成新 ID，历史条目也可能全部变成新条目。对照至少两种阅读器，记录首次订阅、改名和再次刷新后的结果。给旧条目的迁移策略单独写决策。

现阶段优先只改标题，遵守[地址约定](../../project/domains/addresses.md)。
