---
status: active
domain: publishing
last_verified: 2026-12-14
aliases: [BLOG-017, 试读稿, 仅链接, unlisted]
related_files:
  - posts/07-letter.md
  - tests/visibility.test.ts
---
# BLOG-017 · 一封只发给朋友的试读信

**场景**　作者写了《给林的信，关于纸船》。希望朋友沿着之前收到的试读地址打开最新版，同时希望普通读者浏览站点时不会偶然发现它。

## 验收约定

| 操作 | 读者看到什么 |
| --- | --- |
| 直接打开 `/p/letter-to-lin` | 可以阅读，有转发提示 |
| 用过去寄出的 `/p/letter-v1` 打开 | 一次跳转到当前地址 |
| 搜索「纸船」或点击「随笔」 | 两种结果都不含试读信，标签页保留公开随笔 |
| 查看全部标签 | 只有这篇文章使用的「纸船试读」不出现 |
| 订阅 RSS 或抓取站点地图 | 发现不了该文章及专属标签 |
| 从公开随笔点「接着读」 | 不出现试读信，反向推荐公开随笔则允许 |
| 把状态改回草稿 | 正名和旧地址均返回与不存在文章相同的 404 |

## 这次不做

知道地址的人可以继续转发。无身份校验、口令、撤回已寄出的副本或搜索引擎删除保证。请勿将真正的私密信息写进公开分发的项目文件。

[内容样本](../../../posts/07-letter.md) · [验收测试](../../../tests/visibility.test.ts)

[判断表](../domains/visibility.md) · [决策取舍](../decisions/0003-two-sets.md) · [交付记录](../../plans/completed/017-link-reading.md)
