import { wire } from './context.ts'
import type { Call, Provider, Reply, Request } from './types.ts'

// 一个确定性的教学策略。只使用传入的上下文，不偷看磁盘和完整的会话。
// 这让“日志被截掉”和“调用点没有被检索出来”成为可重现的实验。
export function scripted(repeat = false): Provider {
  return async (req: Request) => {
    const calls: Call[] = []
    const add = (name: string, args: Call['args']) =>
      calls.push({
        id: 'r' + (req.dropped + req.groups.length + 1) + '_' + (calls.length + 1),
        name,
        args,
      })
    const done = (text = '') => ({ text, calls })
    const test = () => add('bash', { command: 'node --test' })
    if (!req.tools.length) return done('只能给出建议：修改 getUser，并检查所有调用者。我无法操作文件。')
    const last = req.groups.at(-1)?.pairs ?? []
    const first = last[0]
    if (repeat) add('read', { path: 'user.ts' })
    else if (!first) test()
    else if (first.result.code === 'passed') return done('已完成修改并复测。')
    else if (first.result.code === 'failed') {
      if (!first.result.content.includes('not ok ')) return done('没有看到失败用例，无法定位问题。')
      if (
        req.groups.some((g) => g.pairs.some((p) => p.result.code === 'edited')) ||
        req.memory.includes('.ts')
      ) {
        return done('复测未通过，请补充调用点及项目规范。')
      }
      const files = req.rules.includes('src/policy.ts')
        ? ['src/policy.ts']
        : [...new Set(['user.ts', ...(req.rules.match(/[a-z]+\.ts/g) ?? [])])]
      for (const path of files) add('read', { path })
    } else if (first.result.code === 'read') {
      for (const { call } of last) {
        const path = String(call.args.path)
        if (path === 'src/policy.ts') {
          add('edit', {
            path,
            before: 'const listed = readable;',
            after: "const listed = readable.filter(p=>p.visibility==='public');",
          })
        } else if (path === 'user.ts') add('edit', { path, before: 'return id', after: 'return { id }' })
        else add('edit', { path, before: 'getUser(id)', after: 'getUser(id).id' })
      }
    } else if (first.result.code === 'edited') test()
    else return done('本轮无法继续，需要检查工具结果。')
    return done()
  }
}

type Fragment = { index?: number; id?: string; function?: { name?: string; arguments?: string } }
type Packet = {
  error?: unknown
  usage?: { prompt_tokens?: number; completion_tokens?: number }
  choices?: { delta?: { content?: string; tool_calls?: Fragment[] }; finish_reason?: string | null }[]
}

// 逐行解码 SSE。一个 UTF-8 字符、一个 JSON 参数甚至一对换行都可能跨越网络分片。
export async function decode(response: Response): Promise<Reply> {
  if (!response.body) throw Error('模型未返回消息体')
  const parts = new Map<number, { id: string; name: string; args: string }>()
  let text = '',
    end = '',
    usage: Reply['usage']
  function accept(packet: Packet) {
    if (packet.error) throw Error('模型服务返回流式错误')
    if (packet.usage)
      usage = { input: packet.usage.prompt_tokens ?? 0, output: packet.usage.completion_tokens ?? 0 }
    const item = packet.choices?.[0]
    if (item?.finish_reason) end = item.finish_reason
    text += item?.delta?.content ?? ''
    for (const f of item?.delta?.tool_calls ?? []) {
      const i = f.index ?? 0,
        part = parts.get(i) ?? { id: '', name: '', args: '' }
      part.id += f.id ?? ''
      part.name += f.function?.name ?? ''
      part.args += f.function?.arguments ?? ''
      parts.set(i, part)
    }
  }
  let pending = '',
    bytes = 0
  const reader = response.body.getReader(),
    decoder = new TextDecoder()
  try {
    while (true) {
      const { done, value } = await reader.read()
      bytes += value?.length ?? 0
      if (bytes > 256000) throw Error('响应超过 256 KB 上限')
      pending += decoder.decode(value, { stream: !done }) + (done ? '\n' : '')
      const lines = pending.split('\n')
      pending = lines.pop()!
      for (const line of lines) {
        if (!line.startsWith('data:')) continue
        const data = line.slice(5).trim()
        if (data && data !== '[DONE]') accept(JSON.parse(data))
      }
      if (done) break
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
  if (!['tool_calls', 'stop'].includes(end)) throw Error('响应被截断或不支持 SSE，未执行工具')
  const calls = [...parts.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, p]) => ({
      id: p.id,
      name: p.name,
      args: JSON.parse(p.args),
    }))
  if ((end === 'tool_calls') !== Boolean(calls.length) || (!calls.length && !text.trim()))
    throw Error('响应不完整')
  return { text, calls, usage }
}

export function live(env: NodeJS.ProcessEnv = process.env): Provider {
  const model = env.LAB_MODEL,
    key = env.LAB_API_KEY
  const url = new URL(
    (env.LAB_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '') + '/chat/completions'
  )
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (!model || (!key && !local)) throw Error('请设置 LAB_MODEL 和 LAB_API_KEY，本地端点可免密钥')
  if (
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.protocol !== 'https:' && !(local && url.protocol === 'http:'))
  )
    throw Error('端点必须为 HTTPS 或本机 HTTP')
  return async (req, signal) => {
    const timeout = AbortSignal.timeout(60000)
    const r = await fetch(url, {
      method: 'POST',
      redirect: 'error',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: 'Bearer ' + key } : {}) },
      body: JSON.stringify({ model, ...wire(req), stream: true, stream_options: { include_usage: true } }),
    })
    if (!r.ok) throw Error('模型接口 HTTP ' + r.status + '，请核对端点、模型和配额')
    try {
      return await decode(r)
    } catch {
      throw Error('无法解析完整的 Chat Completions 工具调用流，已终止')
    }
  }
}
