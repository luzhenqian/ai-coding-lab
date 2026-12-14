---
status: active
domain: discovery
last_verified: 2026-12-14
aliases: [错月, 归档, 日期差一天, 零点, 时区]
related_files:
  - posts/02-clock.md
  - src/discovery.ts
  - tests/discovery.test.ts
---
# 为什么十二月的文章出现在十一月

**现象**　按 UTC 字符串前七位生成归档时，东八区十二月一日 00:05 的文章会进入十一月。这里记录的是本地最小复现，当前服务已用固定东八区分桶。

## 先排除两个假象

1. 查看[原稿](../../../posts/02-clock.md)是否真的带 `+08:00`。没有偏移量属于输入错误。
2. 订阅源显示 11 月 30 日 16:05 GMT 可以是正确结果。检查的是同一时刻在两个展示口径中的日期差，不要重新保存一份往后移八小时的原稿。

## 把错误压缩到两行

```js
const instant = Date.parse('2026-12-01T00:05:00+08:00')
new Date(instant).toISOString().slice(0, 7) // '2026-11'
```

归档使用 [shanghaiDate](../../../src/discovery.ts) 后再取月份。页面上看到的日和归档分桶应共用该函数。排序、到点判断、RSS 仍取原始时刻。

## 如何验证与机器时区无关

```sh
TZ=UTC node --test --test-name-pattern='D03|V04' tests/discovery.test.ts tests/visibility.test.ts
TZ=Asia/Shanghai node --test --test-name-pattern='D03|V04' tests/discovery.test.ts tests/visibility.test.ts
```

本样本两个环境各跑两项，均通过。若将来支持读者自定义时区，固定加八小时的实现就需要重新设计。[当前时间约定](../../project/domains/time.md)
