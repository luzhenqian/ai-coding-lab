# 04　Function Calling 的运行机制

[上一章](03-context.md) · [工具定义](../src/tools.ts) · [下一章　执行环境](05-runtime.md)

理解工具调用最直接的办法，是把其中的三份数据分开看。第一份是给模型的说明，第二份是模型提出的请求，第三份是本地执行的结果。

## 发给模型什么

以 `read` 为例，[schema](../src/tools.ts) 把名称、说明和参数结构转换成接口接受的工具定义。模型只需要知道 path 是必填字符串。宿主程序仍然持有真正读取文件的代码。

```json
{
  "type": "function",
  "function": {
    "name": "read",
    "description": "读取已经允许的源文件",
    "parameters": {
      "type": "object",
      "properties": { "path": { "type": "string" } },
      "required": ["path"],
      "additionalProperties": false
    }
  }
}
```

## 模型请求怎样变成一次文件读取

在 Chat Completions 的流式响应中，四个调用的参数片段可能交错出现。[decode](../src/provider.ts) 先按响应内的 index 把片段放到各自的位置。网络分片也可能把一个中文字符拆开，因此先用流式 TextDecoder 还原文本，再解析 data 行。完整的结束标记到达后，才能解析每个 arguments 字符串。

```text
第一个片段    index 0    {"pa
第二个片段    index 1    {"path":"cache.ts"}
第三个片段    index 0    th":"user.ts"}
```

index 只负责这次响应里的拼接。后续发送结果时，要保留服务给出的调用 id，并让对应的工具消息使用同一个 tool_call_id。把两者混用，多轮调用就可能配错结果。

## 校验、权限和执行

| 工具 | 参数 | 运行规则 |
| --- | --- | --- |
| read | path | 读取业务文件时保留版本，测试文件只读 |
| edit | path、before、after | 原文唯一匹配，版本未变，结果符合本练习允许的补丁 |
| write | path、content | 只可新建一次 NOTES.md |
| bash | command | 只接受精确的 node --test，内部转成固定参数执行 |

说明中的参数约束还要在本地再验证一次。比如 path 是字符串，只能证明类型正确。它是否属于本次任务的允许路径，还得由执行器判断。

## 实验

运行 `node --test tests/provider.test.ts`。测试会逐字节发送包含中文的响应，将两组调用穿插返回，然后模拟一次连接截断。检查为什么未完成的参数永远不会送到文件工具。最后一个测试启动本地 HTTP 服务，完整走一遍接口协议。这个服务只测试协议，不评估实际模型。
