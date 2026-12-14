<!-- rainlog checks v1 -->
# 演示时钟下的路由实测

由 [knowledge.ts](../../scripts/knowledge.ts) 直接执行 [route](../../src/router.ts) 生成。运行 `npm run vault:sync` 刷新，勿手改。

时钟 2026-12-14T10:00:00+08:00。原稿 9 篇，可读 7 篇，公开 6 篇。

## 当前样本

| 短名 | 状态 | 分发 | 详情 | 公开清单 |
| --- | --- | --- | --- | --- |
| small-index | ready | public | 200 | 进入 |
| one-clock | ready | public | 200 | 进入 |
| old-link | ready | public | 200 | 进入 |
| short-report | ready | public | 200 | 进入 |
| tiny-search | ready | public | 200 | 进入 |
| rain-break | ready | public | 200 | 进入 |
| letter-to-lin | ready | unlisted | 200 | 排除 |
| tomorrow | ready | public | 404 | 排除 |
| lighthouse | draft | public | 404 | 排除 |

## 试读信回放

「检出」表示响应出现了试读地址或专属标签。状态码 200 也可能是正确的空搜索结果。

| 入口 | 请求 | 当前状态码 | 单集合 | 当前逻辑 |
| --- | --- | --- | --- | --- |
| 首页 | / | 200 | 检出 | 未检出 |
| 归档 | /archive | 200 | 检出 | 未检出 |
| 标签总览 | /tags | 200 | 检出 | 未检出 |
| 共享标签 | /tag/随笔 | 200 | 检出 | 未检出 |
| 独有标签 | /tag/纸船试读 | 404 | 检出 | 未检出 |
| 站内搜索 | /search?q=纸船 | 200 | 检出 | 未检出 |
| 文章推荐 | /p/rain-break | 200 | 检出 | 未检出 |
| RSS | /rss.xml | 200 | 检出 | 未检出 |
| 站点地图 | /sitemap.xml | 200 | 检出 | 未检出 |

[原始试验](../notes/experiments/017-baseline.md) · [现行规则](../project/domains/visibility.md)
