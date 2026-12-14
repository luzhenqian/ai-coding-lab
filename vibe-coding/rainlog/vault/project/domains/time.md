---
status: active
domain: publishing
last_verified: 2026-12-14
aliases: [定时发布, 时区, UTC, 预约, publishAt, 东八区, shanghaiDate, BLOG_NOW]
related_files:
  - src/config.ts
  - src/discovery.ts
  - src/server.ts
  - src/posts.ts
  - tests/visibility.test.ts
---
# 发布时间、归档月份和订阅时间

这三处都涉及时间，但回答的问题不同。以[零点样本](../../../posts/02-clock.md)为例，`2026-12-01T00:05:00+08:00` 和 `2026-11-30T16:05:00Z` 是同一个时刻。

| 问题 | 数据口径 | 样本答案 |
| --- | --- | --- |
| 能发布了吗 | 就绪，且 `instant <= now` | 刚好相等时即开放 |
| 在哪个月份 | 固定 UTC+08:00 的日历日 | 2026-12 |
| RSS 怎样表示 | 同一时刻的 GMT 字符串 | Mon, 30 Nov 2026 16:05:00 GMT |

## 输入与排序

[parseInstant](../../../src/posts.ts) 要求明确偏移量或 Z，精确到整秒。未指定时区、无效闰日和不存在的月末日期都会被拒绝。内容以毫秒值倒序排列，同一时刻按小写 ASCII 短名升序。文件命名不会改变顺序。

## 两种运行方式

- `npm run demo` 固定为北京时间 2026-12-14 10:00，优先于环境变量。
- `npm start` 取系统时间，也可以用 `BLOG_NOW` 固定一次进程。每轮请求对时钟只取一个值。统一以 [config.ts](../../../src/config.ts) 与 [server.ts](../../../src/server.ts) 为准。

## 用一秒验证边界

在同一项目目录分别运行以下命令，切换前先停止上一个进程。访问 `/p/tomorrow`，前者 404，后者 200。旧名 `/p/next-issue` 同步从 404 变成 308。

```sh
BLOG_NOW=2026-12-15T07:59:59+08:00 npm start
BLOG_NOW=2026-12-15T08:00:00+08:00 npm start
```

[V04](../../../tests/visibility.test.ts) 把边界缩到一毫秒。[D03](../../../tests/discovery.test.ts) 验证跨月。[错月排查](../../kb/troubleshooting/wrong-month.md) 说明为何不能直接截 UTC 日期。本项目只承诺固定偏移量的现代样本，未实现任意地区夏令时规则。
