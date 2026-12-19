import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { runLab } from '../src/loop.ts'
import { live, decode } from '../src/provider.ts'

const packet = (delta: object, finish_reason: string | null = null) =>
  'data: ' + JSON.stringify({ choices: [{ index: 0, delta, finish_reason }] }) + '\r\n\r\n'

test('多个交错调用 + 被拆开的中文字符', async () => {
  const source =
    packet({
      content: '读取',
      tool_calls: [{ index: 0, id: 'a', function: { name: 'read', arguments: '{"pa' } }],
    }) +
    packet({ tool_calls: [{ index: 1, id: 'b', function: { name: 'read', arguments: '{"path":"b"}' } }] }) +
    packet({ tool_calls: [{ index: 0, function: { arguments: 'th":"a"}' } }] }, 'tool_calls')
  const body = new ReadableStream({
    start(out) {
      for (const byte of Buffer.from(source)) out.enqueue(Uint8Array.of(byte))
      out.close()
    },
  })
  const r = await decode(new Response(body))
  assert.equal(r.text, '读取')
  assert.deepEqual(
    r.calls.map((c) => [c.id, c.args.path]),
    [
      ['a', 'a'],
      ['b', 'b'],
    ]
  )
})
test('拒绝空答复、截断、无效参数及非本机明文地址', async () => {
  await assert.rejects(decode(new Response(packet({ content: 'hi' }))))
  await assert.rejects(
    decode(new Response(packet({ tool_calls: [{ index: 0, function: { arguments: '{' } }] }, 'tool_calls')))
  )
  assert.throws(() => live({ LAB_MODEL: 'model', LAB_API_KEY: 'test', LAB_BASE_URL: 'http://example.com' }))
  assert.throws(() => live({}))
})

test('本机协议替身走完整 HTTP、SSE、多工具调用与复测链路，无需外部密钥', async () => {
  const paths = ['user.ts', 'cache.ts', 'greet.ts', 'profile.ts']
  const batches = [
    [['bash', { command: 'node --test' }]],
    paths.map((path) => ['read', { path }]),
    paths.map((path) => [
      'edit',
      path === 'user.ts'
        ? { path, before: 'return id', after: 'return { id }' }
        : { path, before: 'getUser(id)', after: 'getUser(id).id' },
    ]),
    [['bash', { command: 'node --test' }]],
    [],
  ]
  let i = 0
  const observations: string[] = []
  const server = createServer(async (req, res) => {
    let body = ''
    for await (const chunk of req) body += chunk
    const data = JSON.parse(body)
    if (
      req.url !== '/v1/chat/completions' ||
      req.headers.authorization !== 'Bearer local-only' ||
      !data.stream ||
      data.tools.length !== 4
    ) {
      res.writeHead(400).end()
      return
    }
    observations.push(data.messages.at(-1).content)
    const batch = batches[i++]
    res.writeHead(200, { 'content-type': 'text/event-stream' })
    const tool_calls = batch.map(([name, args], index) => ({
      id: 'c' + i + '_' + index,
      index,
      type: 'function',
      function: { name, arguments: JSON.stringify(args) },
    }))
    res.write(batch.length ? packet({ tool_calls }, 'tool_calls') : packet({ content: '完成' }, 'stop'))
    res.end('data: {"choices":[],"usage":{"prompt_tokens":123,"completion_tokens":12}}\n\ndata: [DONE]\n\n')
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const addr = server.address()
    if (!addr || typeof addr === 'string') throw Error('no port')
    const provider = live({
      LAB_MODEL: 'mock',
      LAB_BASE_URL: 'http://127.0.0.1:' + addr.port + '/v1',
      LAB_API_KEY: 'local-only',
    })
    const r = await runLab('00', { provider, config: { live: true } })
    assert.equal(r.status, 'verified')
    assert.equal(i, 5)
    assert.match(observations[1], /not ok/)
    assert.match(observations[4], /passed/)
    assert.doesNotMatch(JSON.stringify(r), /local-only/)
    assert.match(JSON.stringify(r), /输入 123/)
  } finally {
    server.close()
  }
})
