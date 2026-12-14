---
status: active
domain: editorial
last_verified: 2026-12-14
aliases: [AGENTS.md, CLAUDE.md, 启动失败, 缺少头部或正文, 说明文件, P07]
related_files:
  - src/posts.ts
  - tests/posts.test.ts
  - posts/AGENTS.md
---
# 加入 AGENTS.md 后，博客为什么启动失败

**实际遇到的故障。** 为 [posts/](../../../posts/AGENTS.md) 添加局部写作说明后，执行 `npm run vault:sync` 时得到 `AGENTS.md · 缺少头部或正文`。九篇文章都没有改动。知识检查也会生成路由观察值，所以它与服务启动共用同一个原稿读取器。

## 根因

[readPosts](../../../src/posts.ts) 初版只按小写 `.md` 扩展名判断。开发说明文件因此进入文章解析器，而说明文件当然没有标题、分发方式和日期等稿件字段。错误来自**文件发现阶段**，不能靠调整标签、清空缓存或改时钟修复。

## 修复时保留的约束

在调用解析器前排除一组约定好的[保留文件名](../../project/domains/front-matter.md)。其余候选仍须校验。若使用「没有文件头就跳过」的宽松规则，一篇被误删头部的正常文章也会悄悄消失。

## 如何验证

```sh
node --test --test-name-pattern=P07 tests/posts.test.ts
npm run vault:check
```

[P07](../../../tests/posts.test.ts) 创建临时目录，放入多份说明文件和一份正常原稿。修复前同样报错。修复后只读出一篇。接着它添加 `broken.md`，确认这份损坏原稿仍会引发包含文件名的错误。

如果以后需要放更多维护笔记，优先把它们放回 `vault/`。要扩充保留列表时先考虑名字与正常原稿冲突的可能性，再补测试。
