# 01　从零实现一个 Coding Harness

[项目目录](../README.md) · [下一章　主循环](02-loop.md)

有一行实现 `return id`。需求只说把返回值换成 `{ id }`，改完后个人主页却变成了 `/users/[object Object]`。哪里出了问题？

在 [profile.ts](../examples/team/profile.ts) 中，原来的代码把返回值直接拼到 URL 后面。现在它得取对象的 `.id`。同一个依赖还存在于 [缓存键](../examples/team/cache.ts)和[问候语](../examples/team/greet.ts)。模型会写这行表达式，和它能找齐需要改的地方，是两个可以分开验证的问题。

## 第一步　让结果可以被反驳

从本项目目录运行下面两条命令。第一条故意返回非零状态，第二条单独运行。

```bash
node --test examples/team/team.test.ts
node cli.ts 00
```

测试共四项。直接运行时，新的返回值契约失败，三个旧调用方通过。通过 Harness 执行时，它先看到同一份失败，随后在临时副本中修改四个文件并复测。再次运行第一条命令仍会失败，因为原始样例始终保留故障。

## 第二步　先实现一个只会读文件的循环

在项目目录另建 `first.ts`，只需 Node 内置 API。这个练习把模型换成决策函数，固定读取一个可信样例。

```ts
import { readFileSync } from 'node:fs'

function decide(file?: string) {
  if (file === undefined) return { tool: 'read' } as const
  return { answer: file.includes('getUser(id).id') ? '已取 ID' : '需要检查调用点' } as const
}

let file: string | undefined
for (let round = 1; round <= 3; round++) {
  const next = decide(file)
  if ('answer' in next) {
    console.log(next.answer)
    break
  }
  file = readFileSync('examples/team/profile.ts', 'utf8')
}
```

执行 `node first.ts`。你会看到「需要检查调用点」。第一次决策只提出读取请求，读文件的是宿主程序，第二次决策才拥有文件内容。把循环上限改成 1，观察为什么拿到文件后仍然没有答案。

## 第三步　把职责分开

从这个最小版本向外扩展时，可以按需要逐步引入六个组件。

| 最小版本的变量或动作 | 对应实现 | 需要增加的约束 |
| --- | --- | --- |
| for | [主循环](../src/loop.ts) | 任务中止、整批额度、结束判定 |
| decide | [适配器](../src/provider.ts) | 把流式消息转换成调用或答复 |
| file | [上下文](../src/context.ts) | 过滤日志、预算与成组历史 |
| read | [工具](../src/tools.ts) | 参数、说明与本地分发 |
| readFileSync | [执行环境](../src/runtime.ts) | 只允许操作练习副本 |
| 两轮之间保留的信息 | [会话](../src/session.ts) | 记录事件、结果和检查点 |

## 怎样判断自己读懂了

去模拟器打开 02，再回到完整流程。两次任务文本相同，区别在于有没有注入项目规则。请分别找出**第一处输入差异**和**第一处工具调用差异**。前者在第 1 轮，后者要到第 2 轮的读文件请求才出现。
