---
status: active
domain: architecture
last_verified: 2026-12-14
aliases: [route, createBlog, snapshot, HTTP, 路由]
related_files:
  - src/server.ts
  - src/router.ts
  - src/policy.ts
  - src/views.ts
  - tests/http.test.ts
---
# 一次请求如何从原稿变成页面

以 `GET /search?q=纸船` 为例。这个词确实在一封信的标题里，演示时钟下搜索仍应返回空结果。了解它在哪里被排除，就能改动搜索而不破坏分发规则。

## 启动阶段

1. [createBlog](../../../src/server.ts) 通过 [readPosts](../../../src/posts.ts) 读取 `posts/` 顶层 Markdown，逐份解析，再检查全局地址冲突。任一原稿错误都会阻止该次启动。
2. 样式表与文章一同读入内存。服务只对 `127.0.0.1` 监听。CSS 单独返回，不映射原稿目录或知识库。只支持 GET、HEAD。
3. 写入新文件或改正文需要重新启动。单纯等待预约时刻不需要重启，前提是运行的是真实时钟。

## 请求阶段

[route](../../../src/router.ts) 接收路径、原稿、当前毫秒和站点基址。它调用一次 [snapshot](../../../src/policy.ts)，再把选定集合交给下游。

| 请求类别 | 交给下游的值 | 最后一步 |
| --- | --- | --- |
| 详情或别名 | `readable` 找正文，`listed` 找推荐 | 正文 200、别名 308、无资格 404 |
| 首页、归档、标签、搜索 | `listed` | [筛选与计数](../../../src/discovery.ts)，再渲染 HTML |
| RSS、站点地图 | `listed` | [视图函数](../../../src/views.ts) 生成 XML |

试读信已在 `listed` 形成前被分离。搜索根本没接触过它。若把过滤挪到模板，搜索结果数和标签数就可能先泄露文章的存在。

## 设计成本

每次内容请求都过滤并排序，工作量随可读条目数增加。没有预计算常驻结果，也没有跨请求缓存。这样做使获取新一篇到点文章的行为易于验证。若引入缓存，应先补跨时刻、撤稿和重命名用例，并明确清除时机。

[单人内容存储决策](../decisions/0001-files.md) · [HTTP 层验证 H01](../../../tests/http.test.ts) · [公开分发约定](../domains/discovery.md)
