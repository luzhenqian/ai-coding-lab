---
status: active
domain: fixtures
last_verified: 2026-12-14
aliases: [样本清单, 演示时钟, 演示地址]
related_files:
  - src/config.ts
  - scripts/cases.ts
  - posts/07-letter.md
---
# 九份原稿分别验证什么

执行 `npm run demo` 后，用 `http://127.0.0.1:4173` 加上下表中的路径。这里放的是作者视角的测试材料，包含未公开的样本路径，不应当作为博客导航发布。

| 原稿 | 请求路径 | 本地演示的观察点 |
| --- | --- | --- |
| [地图](../../posts/01-small-index.md) | `/p/small-index` | 头条，旧名 project-map，一篇文章跨字段命中「ＡＩ 工程」 |
| [零点](../../posts/02-clock.md) | `/p/one-clock` | 当地为十二月，GMT 为十一月 |
| [旧链接](../../posts/03-redirect.md) | `/p/old-link` | 写作与工程笔记两个标签 |
| [排障](../../posts/04-incident.md) | `/p/short-report` | 同标签的推荐候选 |
| [检索](../../posts/05-search.md) | `/p/tiny-search` | 「搜索」独有公开标签 |
| [雨停](../../posts/06-rain.md) | `/p/rain-break` | 与试读信共享「随笔」，跨年归档 |
| [信件](../../posts/07-letter.md) | `/p/letter-to-lin` | 两代别名、转发提示、专属标签 |
| [明信片](../../posts/08-tomorrow.md) | `/p/tomorrow` | 北京时间 2026-12-15 08:00 整生效 |
| [灯塔](../../posts/09-draft.md) | `/p/lighthouse` | 日期已过仍为草稿 |

原稿、时钟与[入口负例](../../scripts/cases.ts)构成一组可复现的数据。`npm start` 使用系统时钟，可能看到更多文章。比较测试前先核对[演示快照](../generated/observations.md)。

## 怎么替换样本

如果要把项目作为自己的博客起点，先复制一个干净版本，保留这一份用于学习。将演示数据移到独立的测试夹具目录后，再给测试和脚本显式传入目录，避免日常发文改变 D01 之类的固定断言。
