import { ids, scenarios, type Config, type Scenario } from './experiments/catalog.ts'
import { runLab } from './src/loop.ts'
import type { Report } from './src/types.ts'
import { parseArgs } from 'node:util'

function print(r: Report) {
  console.log('\n' + r.id + '  ' + scenarios[r.id as Scenario][0] + '  [' + r.mode + ']\n' + r.task)
  for (const e of r.events) {
    console.log('  ' + e.round + '  ' + e.owner.padEnd(9) + ' ' + e.title)
    if (['context', 'runtime', 'provider'].includes(e.owner))
      console.log('                ' + e.detail.split('\n').slice(0, 3).join('  '))
  }
  if (r.diff) console.log('\n' + r.diff)
  console.log(
    '\n' + r.status + ' · ' + r.rounds + ' 轮 · ' + r.calls + ' 次工具调用 · ' + r.events.length + ' 个事件'
  )
  console.log(r.events.at(-1)?.detail)
}

try {
  const { positionals, values: v } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean' },
      json: { type: 'boolean' },
      live: { type: 'boolean' },
      pause: { type: 'boolean' },
      tail: { type: 'boolean' },
      db: { type: 'string' },
      budget: { type: 'string' },
      rounds: { type: 'string' },
      calls: { type: 'string' },
    },
  })
  const key = positionals[0] ?? '00'
  if (v.help) {
    console.log(
      'node cli.ts [00..08|all|rainlog|resume] [--live] [--tail] [--budget N] [--rounds N] [--calls N] [--db 文件] [--pause] [--json]'
    )
    for (const id of ids) console.log(id + '  ' + scenarios[id][0])
  } else if (key === 'all') {
    if (positionals.length > 1 || Object.keys(v).length) throw Error('all 不接受额外参数')
    for (const id of ids.filter((k) => k !== 'rainlog')) {
      const r = await runLab(id)
      console.log(id, scenarios[id][0], r.status, r.calls + ' 次工具调用')
      if (r.status !== scenarios[id][2]) process.exitCode = 1
    }
  } else {
    const id = (key === 'resume' ? '08' : key) as Scenario
    if (!ids.includes(id) || positionals.length > 1) throw Error('未知场景，请运行 node cli.ts --help')
    if (key === 'resume' && Object.keys(v).some((k) => !['db', 'json'].includes(k)))
      throw Error('恢复时只接受 --db 与 --json')
    const config: Partial<Config> = {}
    if (v.budget !== undefined) config.budget = Number(v.budget)
    if (v.rounds !== undefined) config.rounds = Number(v.rounds)
    if (v.calls !== undefined) config.maxCalls = Number(v.calls)
    if (v.tail) config.tail = true
    if (v.live) config.live = true
    const abort = new AbortController()
    process.once('SIGINT', () => abort.abort())
    const r = await runLab(id, {
      config,
      db: v.db,
      pause: v.pause,
      resume: key === 'resume',
      signal: abort.signal,
    })
    if (v.json) console.log(JSON.stringify(r))
    else print(r)
    if (!['verified', 'paused'].includes(r.status)) process.exitCode = 1
  }
} catch (e) {
  console.error(e instanceof Error ? e.message : '执行失败')
  process.exitCode = 2
}
