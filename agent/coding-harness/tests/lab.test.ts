import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { runLab } from '../src/loop.ts'
import { Session } from '../src/session.ts'
import { config } from '../experiments/catalog.ts'
import { wire } from '../src/context.ts'
import { Runtime } from '../src/runtime.ts'
import { dispatch, validate } from '../src/tools.ts'
import type { State, Provider } from '../src/types.ts'

const temp = () => mkdtempSync(join(tmpdir(), 'lab-test-'))
const root = resolve(import.meta.dirname, '..')

test('00 一条需求，多轮推理，验收必须基于最后一次编辑', async () => {
  const r = await runLab()
  assert.equal(r.status, 'verified')
  assert.deepEqual([r.rounds, r.calls], [5, 10])
  assert.equal(r.events.length, 41)
  assert.match(r.diff, /getUser\(id\).id/)
  assert.deepEqual(
    r.events.filter((e) => e.detail.startsWith('通过 ')).map((e) => e.detail.slice(3, 6)),
    ['3/4', '4/4']
  )
  assert.deepEqual([...new Set(r.events.map((e) => e.owner))].sort(), [
    'context',
    'loop',
    'provider',
    'runtime',
    'session',
    'tools',
  ])
  assert.ok(!JSON.stringify(r).includes(tmpdir() + '/harness-lab-'))
})

test('01 从请求中移除工具，零次执行', async () => {
  const r = await runLab('01')
  const q = r.events.find((e) => e.request)!.request!
  assert.ok(!('tools' in wire(q)))
  assert.deepEqual([r.status, r.calls, r.diff], ['no_tools', 0, ''])
})
test('02 没有项目规则时，教学策略只修改定义，遗漏的三个调用点被测试抓到', async () => {
  const r = await runLab('02')
  assert.equal(r.status, 'unverified')
  assert.ok(r.events.some((e) => e.detail.startsWith('通过 1/4')))
  assert.ok(!r.diff.includes('profile.ts'))
})
test('03 原始日志在 SQLite，截尾后模型看不到第一个错误', async () => {
  const dir = temp()
  try {
    const path = join(dir, 'log.sqlite')
    const r = await runLab('03', { db: path })
    assert.equal(r.status, 'verified')
    const db = new Session(path)
    const log = String(db.db.prepare('SELECT body FROM logs WHERE id=1').get()?.body)
    db.close()
    assert.equal(log.split('\n').length, 20000)
    assert.match(log.slice(0, 200), /not ok 1/)
    const tail = await runLab('03', { config: { tail: true } })
    assert.equal(tail.status, 'unverified')
    assert.doesNotMatch(
      tail.events.filter((e) => e.request).at(-1)!.request!.groups[0].pairs[0].result.content,
      /not ok /
    )
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
test('04 每组请求与结果同进同出，太小则停止发送', async () => {
  const r = await runLab('04')
  const q = r.events.flatMap((e) => (e.request ? [e.request] : []))
  assert.equal(r.status, 'verified')
  assert.ok(q.some((x) => x.dropped > 0))
  for (const x of q) {
    assert.ok(x.estimate <= x.budget)
    const wireText = JSON.stringify(wire(x))
    for (const g of x.groups)
      for (const { call } of g.pairs) assert.equal(wireText.split('"' + call.id + '"').length, 3)
  }
  const small = await runLab('04', { config: { budget: 850 } })
  assert.equal(small.status, 'budget')
  assert.ok(!small.events.some((e) => e.round === small.rounds && e.owner === 'provider'))
})
test('05 拒绝首个写入后，磁盘副本不变', async () => {
  const r = await runLab('05')
  assert.deepEqual([r.status, r.diff], ['blocked', ''])
})
test('06 并发用户的编辑受到保护', async () => {
  const r = await runLab('06')
  assert.equal(r.status, 'conflict')
  assert.match(r.diff, /用户刚刚/)
  assert.doesNotMatch(r.diff, /return \{ id \}/)
})
test('07 轮次和调用分别计费，超出额度不执行半批', async () => {
  assert.equal((await runLab('07')).calls, 4)
  const capped = await runLab('00', { config: { maxCalls: 3 } })
  assert.deepEqual([capped.status, capped.calls], ['limit', 1])
  await assert.rejects(runLab('07', { config: { rounds: -1 } }))
})
test('08 在独立进程恢复；不能重放旧写入，也不能覆盖已有数据库', () => {
  const dir = temp()
  try {
    const db = join(dir, 'session.sqlite')
    const cli = (...args: string[]) =>
      spawnSync(process.execPath, ['cli.ts', ...args, '--json', '--db', db], {
        cwd: root,
        encoding: 'utf8',
      })
    const pause = cli('08', '--pause')
    assert.equal(JSON.parse(pause.stdout).status, 'paused')
    assert.equal(cli('08', '--pause').status, 2)
    const done = JSON.parse(cli('resume').stdout)
    assert.deepEqual([done.status, done.calls], ['verified', 10])
    assert.equal(cli('resume').status, 2)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
test('Rainlog 用原项目 V01–V06 在副本中先复现再修复', async () => {
  const path = resolve(root, '../../vibe-coding/rainlog/src/policy.ts'),
    before = readFileSync(path)
  const r = await runLab('rainlog')
  assert.equal(r.status, 'verified')
  assert.ok(r.events.some((e) => e.detail.startsWith('通过 3/6')))
  assert.ok(r.events.some((e) => e.detail.startsWith('通过 6/6')))
  assert.deepEqual(readFileSync(path), before)
})

test('声明已经修复不能冒充验证通过；拒绝重复编号', async () => {
  const call = { id: 'd', name: 'read', args: { path: 'user.ts' } }
  const falseClaim: Provider = async () => ({ text: '一切正常', calls: [] })
  assert.equal((await runLab('00', { provider: falseClaim })).status, 'unverified')
  const invalid: Provider = async () => ({ text: '', calls: [call, call] })
  const r = await runLab('00', { provider: invalid })
  assert.deepEqual([r.status, r.calls], ['error', 0])
  assert.ok(validate({ ...call, args: { path: 'user.ts', extra: true } }))
})
test('取消信号在第一次工具调用前生效', async () => {
  const r = await runLab('00', { signal: AbortSignal.abort() })
  assert.deepEqual([r.status, r.calls], ['cancelled', 0])
})
test('拒绝未声明路径、测试改写和额外命令，说明文件只写一次', () => {
  const rt = new Runtime(false)
  try {
    const state: State = {
      config: config('00'),
      round: 0,
      count: 0,
      history: [],
      files: { ...rt.initial },
      seen: {},
      passedAt: null,
      interrupted: false,
    }
    const invoke = (name: string, args: Record<string, string>) =>
      dispatch(rt, state, { name, id: 'c', args }).code
    for (const path of ['../user.ts', 'toString', '/tmp/a'])
      assert.equal(invoke('read', { path }), 'blocked')
    assert.equal(invoke('read', { path: 'team.test.ts' }), 'read')
    assert.equal(invoke('edit', { path: 'team.test.ts', before: 'x', after: 'y' }), 'blocked')
    assert.equal(invoke('bash', { command: 'node --version' }), 'blocked')
    assert.equal(invoke('edit', { path: 'user.ts', before: 'id', after: '{}' }), 'invalid')
    assert.equal(invoke('read', { path: 'user.ts' }), 'read')
    assert.equal(invoke('edit', { path: 'user.ts', before: 'return id', after: 'return 7' }), 'blocked')
    const args = { path: 'NOTES.md', content: '复测后再交付' }
    assert.equal(invoke('write', args), 'written')
    assert.equal(invoke('write', args), 'blocked')
    assert.ok(invoke('read', { path: 'NOTES.md' }) === 'read')
    assert.throws(() => rt.restore({ ...state, files: { ...state.files, '../test.ts': 'x' } }))
  } finally {
    rt.close()
  }
})

test('即使候选表达式允许写入，错误属性也过不了验收', async () => {
  const { scripted } = await import('../src/provider.ts')
  const decide = scripted()
  const provider: Provider = async (req) => {
    const reply = await decide(req)
    for (const c of reply.calls)
      if (c.name === 'edit' && c.args.path === 'profile.ts') c.args.after = 'getUser(id).name'
    return reply
  }
  const r = await runLab('00', { provider })
  assert.equal(r.status, 'unverified')
  assert.match(r.diff, /getUser\(id\)\.name/)
  assert.equal(r.events.filter((e) => e.title === '测试未通过').length, 2)
})
