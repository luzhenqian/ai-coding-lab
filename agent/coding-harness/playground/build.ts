import { writeFileSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { runLab } from '../src/loop.ts'
import { schema, names } from '../src/tools.ts'
import { ids, scenarios } from '../experiments/catalog.ts'
import type { Report } from '../src/types.ts'

// 页面只播放真实运行记录。压缩后内联到一个 HTML 中，双击即可离线打开。
const traces: Record<string, Report> = {}
for (const id of ids) {
  const r = await runLab(id)
  if (r.status !== scenarios[id][2]) throw Error(id + ' 运行状态异常：' + r.status)
  traces[id] = r
}
traces.tail = await runLab('03', { config: { tail: true } })
traces.small = await runLab('04', { config: { budget: 850 } })
traces.twice = await runLab('07', { config: { rounds: 2 } })
if (traces.tail.status !== 'unverified' || traces.small.status !== 'budget' || traces.twice.calls !== 2)
  throw Error('对照实验未达到预期')
const payload = gzipSync(JSON.stringify({ traces, scenarios, schemas: names.map(schema) }), {
  level: 9,
}).toString('base64')
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8')
const html = read('template.html')
  .replace('/* STYLES */', () => read('style.css'))
  .replace('/* APP */', () => read('ui.js'))
  .replace('__DATA__', () => payload)
writeFileSync(new URL('index.html', import.meta.url), html)
console.log(Object.keys(traces).length + ' 条执行记录，已写入 playground/index.html')
