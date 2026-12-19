import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { config, type Config, type Scenario } from '../experiments/catalog.ts'
import { scripted, live } from './provider.ts'
import { buildContext } from './context.ts'
import { dispatch, validate } from './tools.ts'
import { Runtime } from './runtime.ts'
import { Session } from './session.ts'
import type { Event, Group, Owner, Provider, Report, State, Status } from './types.ts'

type Options = {
  config?: Partial<Config>
  provider?: Provider
  signal?: AbortSignal
  db?: string
  pause?: boolean
  resume?: boolean
}

const labels: Record<Status, string> = {
  verified: '修改已通过当前版本的全部测试',
  unverified: '缺少通过的复测结果',
  limit: '已达到执行上限',
  conflict: '文件有新变化，已保留用户修改',
  blocked: '权限拒绝，已停止执行',
  error: '执行发生错误',
  no_tools: '只提供建议，未执行任何工具',
  paused: '已保存检查点，等待恢复',
  budget: '剩余输入无法装入预算',
  cancelled: '用户已取消任务',
}

export async function runLab(id: Scenario = '00', options: Options = {}): Promise<Report> {
  if ((options.pause || options.resume) && (!options.db || id !== '08'))
    throw Error('手动中断与恢复需要实验 08 和 --db')
  if (options.db && !options.resume) writeFileSync(options.db, '', { flag: 'wx', mode: 0o600 })
  if (options.resume && !existsSync(options.db!)) throw Error('未找到检查点文件')
  const temp = options.db ? '' : mkdtempSync(join(tmpdir(), 'lab-session-'))
  const path = options.db || join(temp, 'run.sqlite')
  let session: Session | undefined, runtime: Runtime | undefined
  try {
    session = new Session(path)
    const c = { ...config(id), ...options.config, id }
    runtime = new Runtime(id === 'rainlog')
    let s: State = {
      config: c,
      round: 0,
      count: 0,
      history: [],
      files: { ...runtime.initial },
      seen: {},
      passedAt: null,
      interrupted: false,
    }
    const emit = (owner: Owner, title: string, detail: string, extra: Partial<Event> = {}) =>
      session!.record({ owner, round: s.round, title, detail, ...extra })
    const finish = (status: Status, detail = labels[status]): Report => {
      const diff = runtime!.diff(s)
      emit('session', labels[status], detail, { ui: labels[status] })
      return {
        format: 'harness-lab/v1',
        id,
        task: s.config.task,
        mode: s.config.live ? 'live' : 'offline',
        status,
        rounds: s.round,
        calls: s.count,
        events: session!.events(),
        diff,
      }
    }
    function resume() {
      s = session!.load()
      if (s.config.id !== '08' || !s.interrupted || s.config.live) throw Error('仅支持恢复教学实验 08')
      if (session!.events().at(-1)?.title !== labels.paused) throw Error('检查点已经恢复或未处于暂停状态')
      runtime!.restore(s)
      s.passedAt = null
      emit(
        'session',
        '从 SQLite 恢复',
        '在新工作副本中核对并还原 ' + Object.keys(s.files).length + ' 份源文件，旧测试结果失效。',
        { ui: '已恢复修改，等待复测' }
      )
    }
    if (options.resume) resume()
    else emit('session', '收到一条用户任务', s.config.task, { ui: '任务已接收' })
    const cfg = s.config
    if (cfg.live && id !== '00' && id !== 'rainlog')
      throw Error('真实模式支持 00 或 rainlog，八项对照实验固定使用教学策略')
    for (const [n, max] of [
      [cfg.rounds, 64],
      [cfg.maxCalls, 128],
      [cfg.budget, 50000],
    ]) {
      if (!Number.isSafeInteger(n) || n < 1 || n > max) throw Error('预算必须为 1 至 ' + max + ' 的整数')
    }
    const decide = options.provider ?? (cfg.live ? live() : scripted(cfg.repeat))
    const prior = new Set(s.history.flatMap((g) => g.pairs.map((p) => p.call.id)))
    const started = Date.now()
    while (s.round < cfg.rounds) {
      if (options.signal?.aborted) return finish('cancelled')
      if (Date.now() - started > 180000) return finish('limit', '运行时间超出 180 秒，在轮次边界停止')
      s.round++
      emit(
        'loop',
        '开始第 ' + s.round + ' 次决策',
        '轮次 ' + s.round + ' / ' + cfg.rounds + '　·　已执行工具 ' + s.count + ' / ' + cfg.maxCalls
      )
      const req = buildContext(s, runtime.rules)
      emit(
        'context',
        req.dropped ? '压缩较早的工具记录' : '组装模型输入',
        '估算 ' +
          req.estimate +
          ' / ' +
          req.budget +
          ' tokens　·　保留 ' +
          req.groups.length +
          ' 组　·　压缩 ' +
          req.dropped +
          ' 组',
        { request: req }
      )
      if (req.estimate > req.budget)
        return finish('budget', '已保留任务与最近一整组工具记录，仍然超限。本轮没有发送请求。')
      let reply
      try {
        reply = await decide(req, options.signal)
      } catch (error) {
        if (options.signal?.aborted) return finish('cancelled')
        throw error
      }
      if (options.signal?.aborted) return finish('cancelled')
      const usage = reply.usage
        ? '\nAPI 用量：输入 ' + reply.usage.input + ' / 输出 ' + reply.usage.output
        : ''
      emit(
        'provider',
        reply.calls.length ? '请求 ' + reply.calls.length + ' 次工具调用' : '给出最终答复',
        [reply.text, ...reply.calls.map((a) => a.name + ' ' + JSON.stringify(a.args))]
          .filter(Boolean)
          .join('\n') + usage
      )
      if (!reply.calls.length) {
        if (!cfg.tools) return finish('no_tools')
        const verified = s.passedAt !== null && s.passedAt === runtime.version() && Boolean(runtime.diff(s))
        return finish(verified ? 'verified' : 'unverified', reply.text)
      }
      if (s.count + reply.calls.length > cfg.maxCalls)
        return finish('limit', '整批请求超出工具额度，本批未执行')
      // 先检查整批编号和参数。避免第一项写入后才发现后面的调用不能配对。
      for (const call of reply.calls) {
        if (typeof call.id !== 'string' || !call.id || prior.has(call.id))
          return finish('error', '调用编号缺失或重复')
        prior.add(call.id)
        const reason = validate(call)
        if (reason) return finish('error', reason)
      }
      const group: Group = { text: reply.text, pairs: [] }
      for (const call of reply.calls) {
        if (options.signal?.aborted) return finish('cancelled')
        s.count++
        emit('tools', call.name + ' · 参数有效', call.id + '\n' + JSON.stringify(call.args, null, 2))
        const result = dispatch(runtime, s, call)
        const ui = {
          read: '已读取 ' + call.args.path,
          edited: '已修改 ' + call.args.path,
          written: '已创建说明',
          passed: '复测通过',
          failed: '测试未通过',
          blocked: '请求被拒绝',
          invalid: '参数需要调整',
          conflict: '检测到文件冲突',
          error: '运行异常',
        }[result.code]
        emit('runtime', ui, result.detail ?? result.content, { ui })
        const log = runtime.logs.pop()
        if (log) session.log(log)
        group.pairs.push({ call, result })
        if (result.code === 'blocked' || result.code === 'conflict' || result.code === 'error')
          return finish(result.code, result.content)
      }
      s.history.push(group)
      emit('session', '记录工具结果', group.pairs.map((p) => p.call.id + ' → ' + p.result.code).join('\n'))
      if (cfg.interrupt && !s.interrupted && group.pairs.some((p) => p.result.code === 'edited')) {
        s.interrupted = true
        session.save(s)
        const paused = finish('paused', '模拟应用退出，当前文件与已完成的工具组已经落盘。')
        if (options.pause) return paused
        // 真正释放原有数据库连接和临时副本。下一轮从持久化状态恢复。
        session.close()
        runtime.close()
        session = new Session(path)
        runtime = new Runtime(false)
        resume()
      }
    }
    return finish('limit')
  } finally {
    session?.close()
    runtime?.close()
    if (temp) rmSync(temp, { recursive: true, force: true })
  }
}
