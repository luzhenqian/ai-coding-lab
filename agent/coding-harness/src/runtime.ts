import { mkdtempSync, readFileSync, writeFileSync, rmSync, mkdirSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import type { Result, State } from './types.ts'

const note = 'NOTES.md'
const change = '// 用户刚刚加入的注释，不能覆盖。\n'
const block = (content: string): Result => ({ code: 'blocked', content })
const read = (p: string) => readFileSync(p, 'utf8').replaceAll('\r\n', '\n')

// 留下错误证据而非一长串进度信息。tail 是故意保留的对照策略。
export function summarize(lines: string[], tail: boolean) {
  if (tail) return lines.slice(-100).join('\n')
  const errors = lines.filter((line) => line.startsWith('not ok '))
  const start = lines.findIndex((line) => line.startsWith('not ok '))
  const stack = lines.find((line) => line.includes('TestContext.'))
  return [
    lines.find((line) => line.startsWith('# pass ')),
    ...errors,
    ...(start < 0 ? [] : lines.slice(start + 1, start + 15)),
    stack,
  ]
    .filter(Boolean)
    .join('\n')
    .slice(0, 1300)
}

export class Runtime {
  root = mkdtempSync(join(tmpdir(), 'harness-lab-'))
  initial: Record<string, string> = {}
  allowed: Record<string, string[]> = {}
  rules = ''
  logs: string[] = []
  suite = 'team.test.ts'
  expected = 4

  constructor(rain: boolean) {
    try {
      const source = resolve(
        import.meta.dirname,
        rain ? '../../../vibe-coding/rainlog' : '../examples/team'
      )
      const copy = (path: string) => {
        const body = read(join(source, path))
        mkdirSync(dirname(join(this.root, path)), { recursive: true })
        writeFileSync(join(this.root, path), body)
        return body
      }
      writeFileSync(join(this.root, 'package.json'), '{"type":"module"}')
      if (rain) {
        // 只复制执行测试所需的源文件与文章。模型不会收到博客原文。
        this.suite = 'tests/visibility.test.ts'
        this.expected = 6
        for (const dir of ['src', 'posts']) {
          for (const f of readdirSync(join(source, dir))) {
            if (dir === 'src' ? f.endsWith('.ts') : /^\d+-.+\.md$/.test(f)) copy(dir + '/' + f)
          }
        }
        copy('scripts/cases.ts')
        const path = 'src/policy.ts'
        const clean = read(join(this.root, path))
        const old = clean.replace("readable.filter(p=>p.visibility==='public')", 'readable')
        if (clean === old) throw Error('Rainlog 策略已变化，请更新实验适配器')
        this.initial[path] = old
        this.allowed[path] = []
        // 能选择错误的分发方式，但不能插入任意脚本。语义仍要交给测试判定。
        for (const audience of ['public', 'unlisted']) {
          for (const gap of ['', ' ']) {
            for (const param of ['p', 'post']) {
              const expr =
                'readable.filter(' +
                param +
                gap +
                '=>' +
                gap +
                param +
                '.visibility' +
                gap +
                '===' +
                gap +
                "'" +
                audience +
                "')"
              this.allowed[path].push(
                old.replace('const listed = readable;', 'const listed = ' + expr + ';')
              )
            }
          }
        }
        this.rules =
          read(join(source, 'vault/project/domains/visibility.md')).split('## 最容易')[0].trim() +
          '\n只修改 src/policy.ts，使用 readable.filter 过滤公开列表。保持原排版，箭头函数参数用 p，严格相等，字符串用单引号。'
      } else {
        for (const path of ['user.ts', 'profile.ts', 'cache.ts', 'greet.ts']) {
          const body = copy(path)
          this.initial[path] = body
          this.allowed[path] =
            path === 'user.ts'
              ? ['{ id }', '{id}', '{ id: id }', '{ name: id }'].map((expr) =>
                  body.replace('return id', 'return ' + expr)
                )
              : ['id', 'name', 'userId'].map((key) => body.replace('getUser(id)', 'getUser(id).' + key))
        }
        this.rules = read(join(source, 'AGENTS.md')).trim()
      }
      copy(this.suite)
      for (const [path, body] of Object.entries(this.initial)) writeFileSync(join(this.root, path), body)
    } catch (e) {
      this.close()
      throw e
    }
  }

  // 信任本地仓库里的练习及测试，拒绝执行任意模型生成的程序。
  valid(path: string, body: string) {
    if (path === note) return typeof body === 'string' && body.length <= 4096
    return (
      Object.hasOwn(this.initial, path) &&
      [this.initial[path], ...this.allowed[path], change + this.initial[path]].includes(body)
    )
  }

  restore(state: State) {
    for (const key of Object.keys(this.initial))
      if (!Object.hasOwn(state.files, key)) throw Error('快照缺少文件')
    for (const [path, body] of Object.entries(state.files)) {
      if (!this.valid(path, body)) throw Error('快照与当前示例不兼容')
      writeFileSync(join(this.root, path), body)
    }
  }

  read(state: State, path: string): Result {
    if (path === this.suite) return { code: 'read', content: path + '\n' + read(join(this.root, path)) }
    if (!Object.hasOwn(state.files, path) || !this.valid(path, state.files[path]))
      return block('路径不在可读清单中')
    const body = read(join(this.root, path))
    state.seen[path] = body
    return { code: 'read', content: path + '\n' + body }
  }

  edit(state: State, path: string, before: string, after: string): Result {
    if (!state.config.approve) return block('用户拒绝了写入，工作副本保持不变')
    if (!Object.hasOwn(this.initial, path)) return block('只允许修改本次练习的业务文件')
    if (!Object.hasOwn(state.seen, path)) return { code: 'invalid', content: '请先读取 ' + path }
    const target = join(this.root, path)
    if (state.config.conflict && state.files[path] === this.initial[path]) {
      writeFileSync(target, change + state.files[path])
    }
    const current = read(target)
    if (current !== state.seen[path]) {
      state.files[path] = current
      state.passedAt = null
      return { code: 'conflict', content: '读取后文件已变更，保留用户修改，拒绝旧补丁', detail: current }
    }
    if (!before || current.split(before).length !== 2)
      return { code: 'invalid', content: '原文需唯一匹配，重新读取' }
    const next = current.replace(before, () => after)
    if (next === current || !this.allowed[path].includes(next))
      return block('超出练习允许的变更范围，请检查项目约定')
    writeFileSync(target, next)
    state.files[path] = next
    state.passedAt = null
    delete state.seen[path]
    return { code: 'edited', content: path + ' 已写入', detail: '- ' + before + '\n+ ' + after }
  }

  note(state: State, path: string, body: string): Result {
    if (
      !state.config.approve ||
      path !== note ||
      Object.hasOwn(state.files, note) ||
      !this.valid(path, body)
    ) {
      return block('只能新建一次 NOTES.md，且需要写入权限')
    }
    writeFileSync(join(this.root, note), body, { flag: 'wx' })
    state.files[note] = body
    state.passedAt = null
    return { code: 'written', content: '已新建 ' + note }
  }

  version() {
    // 用真实文件内容核对版本；练习文件很小，无需额外的索引。
    return JSON.stringify(Object.keys(this.initial).map((path) => read(join(this.root, path))))
  }

  test(state: State, command: string): Result {
    if (command !== 'node --test') return block('仅允许固定的 node --test 操作')
    state.passedAt = null
    const version = this.version()
    for (const path of Object.keys(this.initial)) {
      if (!this.valid(path, read(join(this.root, path)))) return block('工作副本出现非练习代码，停止执行')
    }
    const run = spawnSync(process.execPath, ['--test', '--test-reporter=tap', this.suite], {
      cwd: this.root,
      shell: false,
      timeout: 10000,
      maxBuffer: 1024 * 1024,
      encoding: 'utf8',
      env: { TZ: 'UTC', NO_COLOR: '1' },
    })
    if (run.error || run.status === null) return { code: 'error', content: '测试启动失败或超时' }
    const lines = run.stdout
      .trim()
      .replaceAll(this.root, '.')
      .replaceAll(this.root.replaceAll('\\', '/'), '.')
      .split(/\r?\n/)
      .filter((line) => !line.includes('duration_ms:') && !line.startsWith('# duration_ms'))
    const pass = Number(lines.find((l) => l.startsWith('# pass '))?.split(' ')[2])
    if (!Number.isInteger(pass)) return { code: 'error', content: '未收到完整的测试报告' }
    if (state.config.noise) {
      while (lines.length < 20000) lines.push('progress ' + (lines.length + 1))
    }
    this.logs.push(lines.join('\n'))
    const ok = run.status === 0 && pass === this.expected && version === this.version()
    if (ok) state.passedAt = version
    const excerpt = summarize(lines, state.config.tail)
    return {
      code: ok ? 'passed' : 'failed',
      content: excerpt,
      detail:
        '通过 ' +
        pass +
        '/' +
        this.expected +
        '　·　退出码 ' +
        run.status +
        '　·　' +
        lines.length +
        ' 行日志\n' +
        '首个失败行：' +
        (lines.findIndex((l) => l.startsWith('not ok ')) + 1 || '无') +
        '\n' +
        excerpt.slice(0, 550),
    }
  }

  diff(state: State) {
    return Object.entries(state.files)
      .filter(([k, v]) => v !== this.initial[k])
      .map(([path, body]) => {
        const a = (this.initial[path] ?? '').split('\n'),
          b = body.split('\n')
        return [
          path,
          ...a.filter((s) => !b.includes(s)).map((s) => '- ' + s),
          ...b.filter((s) => !a.includes(s)).map((s) => '+ ' + s),
        ].join('\n')
      })
      .join('\n\n')
  }
  close() {
    rmSync(this.root, { recursive: true, force: true })
  }
}
