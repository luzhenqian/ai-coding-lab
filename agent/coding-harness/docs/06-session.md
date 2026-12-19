# 06　SQLite 会话持久化与崩溃恢复

[上一章](05-runtime.md) · [会话代码](../src/session.ts) · [下一章　接入模型](07-live.md)

应用已经把四个文件写好，但复测尚未开始。关掉应用以后，你希望它继续运行测试，还是再把所有修改执行一次？

## 先做一次跨进程恢复

选一个没用过的数据库文件名。在项目目录执行以下命令。

```bash
node cli.ts 08 --pause --db lesson.sqlite
```

这一步返回 paused，累计 9 次工具调用。此时临时副本已清理。换一个终端，回到相同目录，再执行下面的命令。

```bash
node cli.ts resume --db lesson.sqlite --json > resumed.trace.json
```

将 JSON 导入模拟器。第 4 轮前出现「从 SQLite 恢复」，之后只有一次复测。总共 10 次调用。再次尝试恢复同一个已经完成的数据库，会被拒绝。

## 读一次保存下来的状态

使用本地 SQLite 客户端打开刚才的数据库。下面的查询只读。

```sql
SELECT seq,
       json_extract(body, '$.owner') AS component,
       json_extract(body, '$.title') AS event
FROM events ORDER BY seq;

SELECT json_extract(body, '$.round') AS checkpoint_round,
       json_extract(body, '$.count') AS calls_saved
FROM checkpoint;

SELECT id, length(body) AS log_chars FROM logs;
```

检查点仍然保留中断时的轮次和调用数，最新执行结果在事件表末尾。恢复前会检查最后一条事件确实是暂停状态。程序使用新副本恢复已保存的允许文件，清空旧的通过标记，然后继续发起请求。

## 同一批事件的三种用途

| 面向谁 | 需要保留什么 | 本项目的位置 |
| --- | --- | --- |
| 调试的人 | 每个组件、调用编号、失败与修复顺序 | events 与 logs |
| 模型 | 任务、规则、压缩摘要、配对的调用结果 | [buildContext](../src/context.ts) |
| 普通用户 | 当前进度、可检查的变更与结论 | [回放中的用户窗](../playground/ui.js) |

拖动时间轴只读记录，不触发文件操作。恢复任务才会重新进入循环。网页不会将导入的 JSON 当作数据库执行。

## 这套演示还缺少什么

当前按单任务保存，只有实验 08 在指定边界记录可恢复检查点。默认临时数据库随运行结束删除。显式指定 `--db` 才保留数据库，请只恢复自己生成的文件。

要扩展到多项目，先引入 Project、Session、Turn 标识。给每个动作分配唯一调用编号，持久化请求、开始、完成及结果引用。若崩溃发生在外部操作成功但本地尚未记账的间隙，应先核对实际状态。真实系统还需要解决并发恢复、事务一致性、存储加密与保留期限。
