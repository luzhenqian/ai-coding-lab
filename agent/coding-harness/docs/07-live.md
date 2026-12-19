# 07　如何接入真实的大模型

[上一章](06-session.md) · [适配器](../src/provider.ts) · [下一章　扩展项目](08-extend.md)

项目提供两种替换方式。`scripted` 是固定的教学策略，`live` 通过 HTTP 调用兼容 Chat Completions 的接口。二者都返回同一份 Reply，由主循环校验、调度和验收。

## 先核对服务能力

需要支持 `POST /chat/completions`、流式 SSE、函数工具、工具调用 ID 和 `stream_options.include_usage` 的服务与模型。本适配器处理常规的 Chat Completions 消息，不负责转换其他厂商的私有字段。可对照[接口说明](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create)和[函数调用指南](https://developers.openai.com/api/docs/guides/function-calling)。

| 变量 | 用途 |
| --- | --- |
| LAB_MODEL | 服务实际提供且支持工具调用的模型 ID，必填 |
| LAB_API_KEY | 只用于 Authorization 请求头。访问本机服务时可省略 |
| LAB_BASE_URL | 默认 https://api.openai.com/v1，必须是 API 根地址，末尾不要加 chat/completions |

## macOS 或 Linux

先确认目标服务可以接收练习中的文件内容。外部请求会发送任务、项目规则、读取到的源码、测试摘要和工具定义，可能产生费用。只在信任的机器上运行，密钥不要写在仓库、视频画面或命令历史里。

```bash
export LAB_MODEL='替换成模型 ID'
export LAB_BASE_URL='https://api.openai.com/v1'
printf 'API Key（输入不回显）: '
read -rs LAB_API_KEY
echo
export LAB_API_KEY
node cli.ts --live --json > live.trace.json
unset LAB_API_KEY
```

终端不回显密钥。执行结束后，将 `live.trace.json` 导入网页。若命令报错且输出文件为空，请先看终端错误。只要模型服务返回了 usage，模型事件里就可以看到实际用量。网页上写的「估算输入」仍是本地估算。

## 使用本地兼容服务

在已经启动兼容服务的前提下，用实际的本机端口和模型名替换示例值。切换服务前清除原密钥，避免发给新的端点。

```bash
unset LAB_API_KEY
export LAB_BASE_URL='http://127.0.0.1:11434/v1'
export LAB_MODEL='本地支持工具调用的模型 ID'
node cli.ts 00 --live
```

若想运行 Rainlog 练习，使用 `node cli.ts rainlog --live`。其项目规则取自仓库，测试始终针对临时副本。01–08 是确定性实验，不接受 `--live`。

## 为什么返回 unverified 或 blocked

- 模型只给出建议，或者编辑后没有重新测试，会得到 unverified。
- 选择了本练习未授权的文件、命令或替换结果，执行器会返回 blocked。即使代码语义合理，额外空格等文本差异也可能导致拒绝。
- API 返回 400 时，确认模型支持工具和流式用量统计。401 检查密钥。429 检查额度与限流。协议不完整时，程序停止，避免执行残缺的工具参数。
- `node --test tests/provider.test.ts` 可验证本地 HTTP 与流式解析链路。测试使用本机协议替身，不证明某个外部模型一定能完成练习。

若需要适配另一种模型服务，实现 [Provider](../src/types.ts) 类型，并通过 `runLab('00', { provider })` 注入。保留完整的工具调用与结果配对，不要把密钥塞进 Request 或事件数据。
