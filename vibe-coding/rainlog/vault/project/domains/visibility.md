---
status: active
domain: publishing
last_verified: 2026-12-14
aliases: [仅链接, 试读信, 可见性, unlisted, 草稿, readable, listed, snapshot]
related_files:
  - src/policy.ts
  - src/router.ts
  - tests/visibility.test.ts
---
# 能打开的文章，不一定能被发现

**直达看 `readable`，枚举看 `listed`。** 同一次请求里的两份清单使用同一个时刻。它们只能由 [snapshot](../../../src/policy.ts) 计算。产品边界见 [BLOG-017](../features/link-reading.md)。

## 判断表

| 文章状态 | 正名 | 旧地址 | 公开列表和订阅 |
| --- | --- | --- | --- |
| 草稿，任何日期 | 404 | 404 | 排除 |
| 就绪，尚未到点 | 404 | 404 | 排除 |
| 就绪且到点，`public` | 200 | 308 | 纳入候选 |
| 就绪且到点，`unlisted` | 200 | 308 | 排除 |

`state` 解决稿件是否就绪，`publishAt` 解决何时生效，`visibility` 解决可以在哪些地方被发现。到点的定义见[时间规则](time.md)。旧地址只在文章已有阅读资格时生效，详见[别名约定](addresses.md)。

## 最容易漏掉的两个方向

**从公开页看出去。** 公开随笔与试读信同属「随笔」。相关内容、标签计数、搜索命中数、RSS 和站点地图都不能出现试读信。只有信在使用的「纸船试读」标签在公开标签页返回 404。

**从试读页看回来。** 信可以推荐公开随笔。专属标签可以在正文页显示文字，但不链接到一个不存在的公开标签页。试读页和旧链接带 `X-Robots-Tag`，正文还有转发提示。

## 临界反例

把 `listed` 替换成 `readable` 后，首页仍然能打开，收件人仍然能阅读，普通的 200 状态检查甚至可能全部通过。只有检查响应中不该出现的标记才会捕捉到回归。见[实测对照](../../generated/observations.md)。

## 如何验证

[可见性测试 V01–V06](../../../tests/visibility.test.ts) 同时验证正文、旧链接、时刻和状态组合。[D07](../../../tests/discovery.test.ts) 验证专属标签不产生死链。

```sh
node --test tests/visibility.test.ts
npm run replay
```

这套规则不提供私密阅读能力。直接转发地址仍然可读，下载源码也能看到原始文件。[决策背景](../decisions/0003-two-sets.md)
