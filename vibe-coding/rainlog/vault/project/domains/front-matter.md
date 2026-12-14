---
status: active
domain: editorial
last_verified: 2026-12-14
aliases: [front matter, 原稿格式, parsePost, Markdown, 标题, 标签格式]
related_files:
  - src/posts.ts
  - src/markup.ts
  - tests/posts.test.ts
---
# 原稿如何被读取和校验

原稿放在 `posts/` 顶层，扩展名为小写 `.md`。文件名只方便作者排序。读者地址来自 `slug`。保留以下说明文件名，不作为文章读取，匹配时不区分大小写。`AGENTS.md`、`AGENTS.override.md`、`CLAUDE.md`、`CLAUDE.local.md`、`README.md`。其余候选仍严格检查。详见[启动失败排查](../../kb/troubleshooting/instructions-as-posts.md)。

完整示例见[第一篇原稿](../../../posts/01-small-index.md)。

## 文件头协议

头部用独立一行的 `---` 开始和结束。每行一个字段，按第一个半角冒号分隔，值按文本解析。多值字段只认半角逗号。引号不会被剥离。不要使用 YAML 数组、嵌套、注释或头部空行。

| 字段 | 必填 | 写法与约束 |
| --- | --- | --- |
| `slug` | 是 | 小写英文字母或数字，词间可用单个短横线 |
| `aliases` | 否 | 历史短名列表，不用时省略整行 |
| `title`、`summary` | 是 | 各占一行，不接受空值 |
| `tags` | 是 | 至少一个，不重复，单个最多 24 个字符，可用字母、数字、汉字及 `.#+-` |
| `state` | 是 | `draft` 或 `ready` |
| `visibility` | 是 | `public` 或 `unlisted`，草稿也需声明 |
| `publishAt` | 是 | 如 `2026-12-01T00:05:00+08:00`，详见[时钟约定](time.md) |

[parsePost](../../../src/posts.ts) 拒绝未知键和重复键。正文也不能为空。解析后还会做[全局地址检查](addresses.md)。

## 正文支持到哪里

[renderBody](../../../src/markup.ts) 支持空行分段、二级标题、引语、短横线列表、围栏代码块、粗体和行内代码。各块之间留空行。HTML 视为普通文字。图片、复杂表格、普通 Markdown 链接与嵌套语法均不属于这个渲染器的功能。

这里的简化格式只约束**博客原稿**。知识文档可以使用普通 Markdown 表格、链接及元数据。

[解析器测试 P01–P07](../../../tests/posts.test.ts) · [撰稿流程](../../kb/recipes/write-post.md)
