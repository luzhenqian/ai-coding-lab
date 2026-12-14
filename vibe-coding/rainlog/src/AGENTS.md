# 服务代码约定

- 先读[请求路径](../vault/project/architecture/request.md)。解析、可见性、查询和渲染分层。渲染函数不读取原稿目录，不自行取当前时间。
- 新的枚举入口只能从 `listed` 继续筛选。只要会返回名称、链接、数量或推荐，便需要验证未公开标记不出现。参考[负例设计](../vault/kb/patterns/negative-probes.md)。
- 保持 XML 转义、GET/HEAD 一致性和 404 同形。路由改变时检查 [HTTP 测试](../tests/http.test.ts) 和[分发测试](../tests/discovery.test.ts)。内置 TypeScript 执行不承担类型检查。
- `scripts/cases.ts` 里的 `singleSet` 只在演示与测试中使用。不要把它接到默认请求链路。
