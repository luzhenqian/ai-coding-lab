# 08　如何开发自己的 Coding Agent

[上一章](07-live.md) · [回到项目](../README.md)

最适合继续动手的一步，是把这个 Harness 接到仓库内另一个已经有规则、有测试的项目上。先运行随附的 Rainlog 实战，再替换策略或开发新任务。

## 跟着一封试读信读源码

```bash
node cli.ts rainlog --json > rainlog.trace.json
```

1. 打开[当前规则](../../../vibe-coding/rainlog/vault/project/domains/visibility.md)。能通过链接阅读和能出现在公开列表里，有什么区别？
2. 查看[原项目策略](../../../vibe-coding/rainlog/src/policy.ts)。`readable` 根据稿件状态和时间计算，`listed` 再筛选公开文章。
3. 阅读 [Runtime 的初始化](../src/runtime.ts)。程序只在副本中把 listed 指向 readable，以便复现旧故障。正式项目文件不发生变化。
4. 打开[原回归用例](../../../vibe-coding/rainlog/tests/visibility.test.ts)。V01 同时探测首页、归档、标签总览、共享标签、独有标签、搜索、推荐、RSS 和站点地图。V05 覆盖状态组合，V06 检查标签。应当先看到这三项失败。
5. 在网页导入回放。检查初测 3/6、单处策略修改和复测 6/6。点击最终变更，确认测试代码没有被改动。

这是一次受约束的真实回归。它检查仓库本地路由产出的内容。没有访问生产网站，也不意味着能撤回读者已经保存的副本。

## 写一个会过早结束的适配器

在项目根目录创建 `early.ts`。

```ts
import { runLab } from './src/loop.ts'
import type { Provider } from './src/types.ts'

const early: Provider = async () => ({ text: '已经改好了', calls: [] })
const report = await runLab('00', { provider: early })
console.log(report.status, report.calls)
```

执行 `node early.ts`。预期结果是 `unverified 0`。现在把自己的适配器接到同一位置。只要它遵守协议，循环、权限和测试都能复用。

## 把示例扩展成新任务

假设你要为 Rainlog 增加按标签订阅。先读[已有交接](../../../vibe-coding/rainlog/vault/plans/active/018-tag-feed.md)，再按下面的顺序开发。这个新需求留作练习，仓库中的现有实战只修复试读信问题。

| 改动位置 | 要回答的问题 | 最小验收 |
| --- | --- | --- |
| 场景目录 | 用户到底要求哪些行为？ | 保留全站订阅，增加标签订阅 |
| 项目规则 | 哪些材料能证明边界？ | 列出公开分发与独有标签的规则 |
| 测试副本 | 怎么证明旧版不满足需求？ | 先写一个失败正例和一个负例 |
| 运行时 | 哪些文件可以编辑？ | 明确补丁范围，独立保存验收用例 |
| 主循环 | 什么时候算完成？ | 修改后重新执行既有和新增测试 |
| 模拟器 | 后来的读者能否重现这次修改？ | 重建回放，核对结果和差异 |

## 设计一组有解释力的评估

保持需求、仓库版本和测试一致，每次只改变项目规则是否注入、日志裁剪策略或预算中的一项。记录验证通过率、工具次数、输入输出用量、停止原因和误改文件。真实模型会有波动，重复运行并保留每次失败。教学策略适合回归自身的程序逻辑，不能用来给模型能力排名。
