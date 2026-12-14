---
status: completed
domain: testing
last_verified: 2026-12-14
aliases: [BLOG-017, 历史基线, 单集合, 试读信实验]
related_files:
  - scripts/cases.ts
  - scripts/replay.ts
  - tests/visibility.test.ts
---
# 实验 017 · 从九个入口重放一次误收录

这是模拟项目内实际运行的本地对照。没有虚构生产事故、用户投诉或工单日期。第一轮与修复后都使用 Node 24.24.0，演示时钟为北京时间 2026 年 12 月 14 日 10:00。

## 第一次失败

旧函数把 `listed` 直接赋值为 `readable`。先运行 `node --test tests/visibility.test.ts`，六项中 V02、V03、V04 通过，V01、V05、V06 失败。

| 用例 | 预期 | 当时的输出 |
| --- | --- | --- |
| V01 入口负例 | 空数组 | 首页、归档、标签总览、共享标签、独有标签、站内搜索、文章推荐、RSS、站点地图 |
| V05 状态组合 | 试读信候选数为 0 | 1 |
| V06 专属标签 | 404 | 200 |

详情、旧地址和发布时间的断言已通过。若只改首页模板，其他入口仍取同一份错误集合。那样的修复没有进入实现。

## 只改变集合选择

```diff
- const listed = readable;
+ const listed = readable.filter(p=>p.visibility==='public');
```

[策略函数](../../../src/policy.ts) 的这项修改消除了九个入口的标记。另在[详情视图](../../../src/views.ts)将只属于试读信的标签渲染成文字，避免读者点击后进入一个故意返回 404 的公开页面。V01–V06 复测全部通过。

## 现在怎样复现

执行 `npm run replay`。[singleSet](../../../scripts/cases.ts) 在同一个版本的路由上复现旧集合选择，正式服务仍走当前策略。不需要修改源码或切换分支。观察[两列实测结果](../../generated/observations.md)。

这个实验只覆盖固定内容、指定时刻及列出的入口。它没有测试网络代理缓存、真实搜索引擎收录或第三方阅读器撤回历史内容。

[最终决策](../../project/decisions/0003-two-sets.md) · [可复用测试方法](../../kb/patterns/negative-probes.md)
