'use strict'
const $ = (id) => document.getElementById(id)
const icons = {
  start: 'M3 5v14m17-14L8 12l12 7z',
  prev: 'M6 5v14m12-13-7 6 7 6',
  next: 'M18 5v14M6 6l7 6-7 6',
  play: 'M7 5v14l12-7z',
  pause: 'M8 5v14M16 5v14',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M6 6l12 12M6 18L18 6',
  import: 'M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  book: 'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  github:
    'M8 21v-3c-3 1-4 0-5-2m13 5v-3q0-2-1-2c5-1 6-3 6-6q0-3-2-4 1-2 0-4-2 0-4 2-3-1-6 0-2-2-4-2-1 2 0 4-2 1-2 4c0 3 1 5 6 6q-1 0-1 2',
  stack: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  loop: 'M4 11a8 8 0 0 1 14-4l2 2m0-6v6h-6m6 4a8 8 0 0 1-14 4l-2-2m0 6v-6h6',
  provider: 'M12 2q0 10 10 10-10 0-10 10 0-10-10-10Q12 12 12 2zM20 2v5M17.5 4.5h5',
  tools: 'M14 4a6 6 0 0 0-4 8L3 19l2 2 7-7a6 6 0 0 0 8-7l-4 4-3-3 4-4z',
  runtime: 'M2 4h20v16H2zM6 9l3 3-3 3m6 0h5',
  session: 'M3 6a9 3.5 0 1 0 18 0 9 3.5 0 1 0-18 0v12a9 3.5 0 1 0 18 0V6M3 12a9 3.5 0 1 0 18 0',
  monitor: 'M2 4h20v13H2zM9 21h6m-3-4v4',
  diff: 'M6 3h12v18H6zM9 9h6m-3-3v6m-3 4h6',
  list: 'M4 6h.1M4 12h.1M4 18h.1M9 6h12M9 12h12M9 18h12',
  overview: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  rain: 'M6 15a4 4 0 0 1-1-8 7 7 0 0 1 14 1 4 4 0 0 1-1 7H6m1 3-1 3m6-3-1 3m6-3-1 3',
}
function icon(name, size = 17) {
  return (
    '<svg width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="' +
    (name === 'play' ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    icons[name] +
    '"/></svg>'
  )
}
const blocks = {
  context: ['上下文管理', 'Context Manager', 'stack', '#65dbc4', '#1ba898'],
  loop: ['智能体循环', 'Agent Loop', 'loop', '#b19aff', '#8663e2'],
  tools: ['工具系统', 'Tool System', 'tools', '#80b8ff', '#528bd9'],
  provider: ['模型适配器', 'Model Provider', 'provider', '#eca6ee', '#c56cca'],
  session: ['会话管理', 'Session Manager', 'session', '#ffc28b', '#d99b3d'],
  runtime: ['执行环境', 'Execution Environment', 'runtime', '#9edca2', '#58a260'],
}
const pad = (x) => String(x).padStart(2, '0')
function el(tag, cls = '', value = '') {
  const x = document.createElement(tag)
  if (cls) x.className = cls
  x.textContent = value
  return x
}
function show(title, ...nodes) {
  stop()
  $('modalTitle').textContent = title
  $('body').replaceChildren(...nodes)
  if (!$('modal').open) $('modal').showModal()
}
let data, id, r, pos, timer, imported, current, key
const end = () => r.events.length - 1
function stop() {
  clearInterval(timer)
  timer = null
  $('play').innerHTML = icon('play')
  $('play').setAttribute('aria-label', '播放')
  document.body.classList.remove('playing')
}
function play() {
  stop()
  if (pos === end()) go(0)
  $('play').innerHTML = icon('pause')
  $('play').setAttribute('aria-label', '暂停')
  document.body.classList.add('playing')
  timer = setInterval(() => go(pos + 1), 1150 / Number($('speed').value))
}
function scrub(i) {
  stop()
  go(i)
}
function drawGraph() {
  for (const [k, [zh, en, image, color]] of Object.entries(blocks)) {
    const b = el('button', 'node')
    b.style.setProperty('--c', color)
    b.dataset.key = k
    b.title = '定位到' + zh + '的下一个事件'
    b.innerHTML =
      '<span class="glyph">' +
      icon(image, 21) +
      '</span><div><strong>' +
      zh +
      '</strong><small>' +
      en +
      '</small></div>'
    b.onclick = () => {
      const next = r.events.findIndex((e, i) => e.owner === k && i > pos)
      const index = next < 0 ? r.events.findIndex((e) => e.owner === k) : next
      if (index < 0) show(zh, el('p', '', '当前条件下没有调用这个组件。'))
      else scrub(index)
    }
    $('map').append(b)
  }
}
function drawNav() {
  const nav = $('library')
  nav.replaceChildren()
  const entry = (k, label, glyph) => {
    const b = el('button', k === id ? 'sel' : '')
    b.dataset.id = k
    if (glyph) b.innerHTML = icon(glyph)
    else b.append(el('span', '', k))
    b.append(document.createTextNode(label))
    b.setAttribute('aria-pressed', String(k === id))
    b.onclick = () => load(k)
    nav.append(b)
  }
  nav.append(el('h3', '', '运行概览'))
  entry('00', '完整流程', 'overview')
  nav.append(el('h3', '', '对照实验'))
  for (let i = 1; i <= 8; i++) entry(pad(i), data.scenarios[pad(i)][0])
  nav.append(el('h3', '', '项目实战'))
  entry('rainlog', 'Rainlog 雨间', 'rain')
  if (imported) entry('custom', '导入的记录', 'import')
}
function load(scenario, variant = scenario) {
  document.body.classList.remove('menu')
  stop()
  id = scenario
  key = variant
  r = id === 'custom' ? imported : data.traces[key]
  const isExp = /^0[1-8]$/.test(id)
  const [headline, sub] = data.scenarios[id] ?? ['导入的记录', r.task]
  $('crumb').textContent = isExp
    ? 'EXPERIMENT  /  ' + id + ' OF 08'
    : id === '00'
      ? 'HARNESS  /  OVERVIEW'
      : id === 'rainlog'
        ? 'CASE STUDY  /  RAINLOG'
        : 'LOCAL  /  TRACE'
  $('title').textContent = id === '00' ? '一次任务，六个组件' : headline
  $('subtitle').textContent = id === '00' ? r.task : sub
  $('variants').replaceChildren()
  const variants = {
    '03': [
      ['03', '提取报错'],
      ['tail', '末尾 100 行'],
    ],
    '04': [
      ['00', '6,000'],
      ['04', '1,450'],
      ['small', '850'],
    ],
    '07': [
      ['twice', '2 轮'],
      ['07', '4 轮'],
    ],
  }
  const choices = variants[id] ?? [
    ['00', '基线'],
    [id, '本次实验'],
  ]
  if (isExp)
    for (const [v, label] of choices) {
      const b = el('button', v === variant ? 'sel' : '', label)
      b.setAttribute('aria-pressed', String(v === variant))
      b.onclick = () => load(id, v)
      $('variants').append(b)
    }
  drawNav()
  $('info').textContent =
    id === 'custom' ? '导入记录仅在浏览器本地解析' : '模型决策由脚本预设，读写与测试由 Node.js 实际执行'
  $('seek').max = end()
  // 直接定位教学观察点，仍可从头播放。基线对照定位到相同的决策轮次。
  const focus = {
    '00': 2,
    '01': 1,
    '02': 2,
    '03': 2,
    '04': 4,
    '05': 3,
    '06': 3,
    '07': 2,
    '08': 4,
    rainlog: 3,
    custom: 1,
  }
  const start = r.events.findIndex((e) => e.request && e.round === focus[id])
  go(start < 0 ? 0 : start)
}
function contextView(q) {
  const c = $('context')
  c.replaceChildren()
  $('json').disabled = !q
  if (!q) {
    c.append(el('p', '', '等待第一次组装上下文。'))
    return
  }
  const meter = el('div', 'meter'),
    caption = el('div'),
    bar = el('i')
  caption.append('估算输入 / 预算', el('b', '', q.estimate + ' / ' + q.budget + ' tok'))
  bar.style.setProperty('--width', Math.min(100, (100 * q.estimate) / q.budget) + '%')
  if (q.estimate > q.budget) bar.style.setProperty('--fill', '#db6776')
  meter.append(caption, bar)
  c.append(meter)
  const field = (k, value, pre = false) => {
    const d = el('div', 'field')
    d.append(el('div', 'tag', k), el(pre ? 'pre' : 'p', '', value))
    c.append(d)
  }
  if (q.estimate > q.budget) field('OVER BUDGET', '超过预算，本轮未发送')
  if (q.memory) field('COMPACTION', q.memory)
  const last = q.groups.at(-1)
  if (last)
    for (const p of last.pairs)
      field('TOOL  /  ' + p.call.name + '  ·  ' + p.result.code, p.result.content, true)
  field('USER', q.task)
  field('PROJECT', q.rules || '未加载项目规则')
  field('TOOLS', q.tools.join('  ·  ') || '工具已关闭')
  field('SYSTEM', q.system)
  field('HISTORY', '保留 ' + q.groups.length + ' 组，已压缩 ' + q.dropped + ' 组。点击 JSON 查看完整输入。')
  c.scrollTop = 0
}
function go(n) {
  pos = Math.max(0, Math.min(end(), n))
  if (pos === end()) stop()
  const e = r.events[pos],
    actors = blocks[e.owner],
    recent = r.events.slice(0, pos + 1)
  $('position').textContent = pad(pos + 1) + ' / ' + endPlusOne()
  $('mode').textContent = (id === 'custom' ? '导入' : '教学') + '回放  /  ' + actors[0]
  $('counter').textContent =
    '第 ' + pad(e.round) + ' 轮  ·  工具 ' + pad(recent.filter((x) => x.owner === 'runtime').length) + ' 次'
  $('seek').value = String(pos)
  $('seek').style.setProperty('--pct', (100 * pos) / Math.max(1, end()) + '%')
  $('reset').disabled = $('prev').disabled = pos === 0
  $('next').disabled = pos === end()
  for (const b of document.querySelectorAll('.node'))
    b.classList.toggle('active', b.dataset.key === e.owner)
  $('links').style.setProperty('--lit', actors[3])
  for (const path of $('links').children)
    path.classList.toggle('on', path.dataset.ends.split(' ').includes(e.owner))
  const log = $('log')
  log.replaceChildren()
  recent.forEach((step, i) => {
    const b = el('button', 'event' + (i === pos ? ' now' : ''))
    const dot = el('i')
    dot.style.setProperty('--dot', blocks[step.owner][4])
    b.append(el('small', '', pad(i + 1)), dot, el('span', '', step.title))
    b.title = blocks[step.owner][0] + ' · 查看详情'
    b.onclick = () => {
      scrub(i)
      inspect()
    }
    log.append(b)
  })
  log.scrollTop = log.scrollHeight
  current = recent.findLast((x) => x.request)?.request
  contextView(current)
  const client = $('client')
  const sender = el('div', 'sender')
  sender.innerHTML = '<i>' + icon('loop', 15) + '</i> HARNESS'
  client.replaceChildren(el('div', 'bubble', r.task), sender)
  if (pos === 0) client.append(el('div', 'progress', '任务已接收'))
  else {
    const items = recent.slice(1).filter((x) => x.ui)
    if (!items.length) client.append(el('div', 'progress', '正在分析任务…'))
    for (const item of items) {
      const row = el('div', 'progress', item.ui)
      if (item.detail.startsWith('通过 ')) row.append(el('small', '', item.detail.split('\n')[0]))
      client.append(row)
    }
  }
  client.scrollTop = client.scrollHeight
}
function endPlusOne() {
  return pad(r.events.length)
}
function inspect() {
  const e = r.events[pos]
  show(
    pad(pos + 1) + ' · ' + e.title,
    el('p', '', blocks[e.owner][1] + '　/　第 ' + e.round + ' 轮'),
    el('pre', '', e.detail)
  )
}
function requestJSON(q) {
  const messages = [
    { role: 'system', content: q.system },
    { role: 'user', content: [q.task, q.rules, q.memory].filter(Boolean).join('\n') },
  ]
  for (const g of q.groups) {
    messages.push({
      role: 'assistant',
      content: g.text || null,
      tool_calls: g.pairs.map(({ call: t }) => ({
        id: t.id,
        type: 'function',
        function: { name: t.name, arguments: JSON.stringify(t.args) },
      })),
    })
    for (const { call: t, result: s } of g.pairs)
      messages.push({ role: 'tool', tool_call_id: t.id, content: s.code + '\n' + s.content })
  }
  return {
    messages,
    ...(q.tools.length ? { tools: data.schemas.filter((s) => q.tools.includes(s.function.name)) } : {}),
  }
}
function outcome() {
  scrub(end())
  const diff = el('pre')
  for (const line of (r.diff || '没有文件变更').split('\n'))
    diff.append(
      el('span', line.startsWith('+') ? 'add' : line.startsWith('-') ? 'remove' : '', line + '\n')
    )
  const retry = el('button', '', '回到开头')
  retry.onclick = () => {
    $('modal').close()
    scrub(0)
  }
  show(
    r.status + ' · ' + r.events.at(-1).title,
    el('p', '', r.rounds + ' 轮决策  /  ' + r.calls + ' 次工具调用  /  ' + r.events.length + ' 个事件'),
    el('p', '', r.events.at(-1).detail),
    el('h3', '', '工作副本变更'),
    diff,
    retry
  )
}
function valid(t) {
  const str = (s) => typeof s === 'string'
  const check = (q) =>
    q &&
    [q.system, q.task, q.memory, q.rules].every(str) &&
    Array.isArray(q.tools) &&
    q.tools.every(str) &&
    [q.budget, q.estimate, q.dropped].every(Number.isFinite) &&
    q.budget > 0 &&
    Array.isArray(q.groups) &&
    q.groups.every(
      (g) =>
        Array.isArray(g.pairs) &&
        g.pairs.every(
          (p) => str(p.call.name) && str(p.call.id) && str(p.result.code) && str(p.result.content)
        )
    )
  return (
    t.format === 'harness-lab/v1' &&
    [t.task, t.diff, t.status].every(str) &&
    Number.isFinite(t.calls) &&
    Number.isFinite(t.rounds) &&
    Array.isArray(t.events) &&
    t.events.length > 0 &&
    t.events.length <= 2000 &&
    t.events.every(
      (e) =>
        str(e.owner) &&
        Object.hasOwn(blocks, e.owner) &&
        (!e.ui || str(e.ui)) &&
        str(e.title) &&
        str(e.detail) &&
        Number.isInteger(e.round) &&
        (!e.request || check(e.request))
    )
  )
}
async function boot() {
  const bytes = Uint8Array.from(atob($('data').textContent.trim()), (c) => c.charCodeAt(0))
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  data = await new Response(stream).json()
  document
    .querySelectorAll('[data-icon]')
    .forEach((b) => b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon)))
  drawGraph()
  window.addEventListener('resize', () => {
    for (const name of ['log', 'client']) $(name).scrollTop = $(name).scrollHeight
  })
  load('00')
  $('menu').onclick = () => document.body.classList.toggle('menu')
  $('veil').onclick = () => document.body.classList.remove('menu')
  $('inspect').onclick = inspect
  $('json').onclick = () =>
    show('请求内容 · 消息与工具定义', el('pre', '', JSON.stringify(requestJSON(current), null, 2)))
  $('reset').onclick = () => scrub(0)
  $('next').onclick = () => scrub(pos + 1)
  $('prev').onclick = () => scrub(pos - 1)
  $('seek').oninput = (e) => scrub(Number(e.target.value))
  $('play').onclick = () => (timer ? stop() : play())
  $('speed').onchange = () => {
    if (timer) play()
  }
  $('result').onclick = outcome
  $('close').onclick = () => $('modal').close()
  $('save').onclick = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(r)], { type: 'application/json' }))
    a.download = 'harness-' + key + '.trace.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }
  $('import').onclick = () => {
    stop()
    $('pick').click()
  }
  $('pick').onchange = async (e) => {
    try {
      const file = e.target.files[0]
      if (!file || file.size > 5 * 1024 * 1024) throw Error()
      const trace = JSON.parse(await file.text())
      if (!valid(trace)) throw Error()
      imported = trace
      load('custom')
    } catch {
      show('导入失败', el('p', '', '请选择 CLI 用 --json 导出的记录，文件上限为 5 MB。'))
    } finally {
      e.target.value = ''
    }
  }
  $('help').onclick = () =>
    show(
      '如何观察一次任务',
      el('h3', '', '01   找到关键帧'),
      el(
        'p',
        '',
        '切换实验后会定位到关键步骤。用左下角的回到开头按钮重新播放，或按左右方向键逐步查看。点击图中的组件可跳转到它的下一次活动。'
      ),
      el('h3', '', '02   对比三个视图'),
      el(
        'p',
        '',
        '左侧点击事件查看详情。中间是最近一次模型输入的摘要，JSON 展示消息和工具定义。右侧只显示用户可见的进展。点击查看结局可直接检查最终状态和变更。'
      ),
      el('h3', '', '03   亲手验证'),
      el(
        'p',
        '',
        '实验 03 切换到末尾 100 行，观察第 2 轮模型能否看到失败原因。实验 04 的三个数值是估算输入预算。切换配置会载入对应的运行记录。'
      ),
      el('pre', '', 'node cli.ts 03 --json > my.trace.json'),
      el(
        'p',
        '',
        '回放不会连接模型或修改文件。要重跑实验，在项目目录运行上面的命令，再导入 JSON。记录可能含源代码，请勿公开敏感数据。'
      )
    )
  document.onkeydown = (e) => {
    if (e.key === 'Escape') document.body.classList.remove('menu')
    if (
      $('modal').open ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      ['INPUT', 'SELECT'].includes(e.target.tagName)
    )
      return
    if (e.key === 'ArrowLeft') scrub(pos - 1)
    else if (e.key === 'ArrowRight') scrub(pos + 1)
    else if (e.code === 'Space' && e.target.tagName !== 'BUTTON') timer ? stop() : play()
    else return
    e.preventDefault()
  }
}
boot().catch(() => {
  $('subtitle').textContent =
    '无法加载回放。请用支持 DecompressionStream 的新版 Chrome、Safari 或 Firefox 打开完整的 index.html。'
})
