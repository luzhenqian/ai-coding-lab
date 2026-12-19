// 每个实验只改动一个主要变量。预期值用于批量验收，不参与运行时决策。
export const scenarios = {
  '00': ['完整流程', '用同一条需求，观察一次任务为何需要多次模型调用。', 'verified'],
  '01': ['关闭工具调用', '去掉工具定义，看模型还能否改变磁盘上的文件。', 'no_tools'],
  '02': ['移除项目上下文', '拿掉项目约定，观察只修改函数定义会漏掉哪些调用点。', 'unverified'],
  '03': ['两万行日志', '对比末尾截取和保留首个错误的策略，追踪报错去了哪里。', 'verified'],
  '04': ['限制 Token 预算', '逐步缩小估算输入预算，看整组工具消息如何被裁剪。', 'verified'],
  '05': ['拒绝写入', '同一条修改请求被拒绝后，检查工作副本有没有发生变化。', 'blocked'],
  '06': ['文件发生冲突', '读文件后模拟人类修改，旧补丁能否覆盖刚写下的内容？', 'conflict'],
  '07': ['阻止无限循环', '模型不断重复读取时，让轮次上限接管。', 'limit'],
  '08': ['崩溃后恢复', '写入完成、复测之前中断，重新打开 SQLite 从检查点继续。', 'verified'],
  rainlog: ['雨间 · 试读信', '在 Rainlog 副本中复现误收录，修复分发策略，跑原项目的六项测试。', 'verified'],
} as const

export type Scenario = keyof typeof scenarios
export const ids = Object.keys(scenarios) as Scenario[]
export const task =
  '将 getUser(id) 的返回值从字符串改为 { id }，同步修改所有调用点，保持对外行为，运行测试。'
export const rainTask =
  '修复 Rainlog 的试读信误收录。链接应当可读，任何公开入口都不能列出试读信。运行可见性测试。'

export function config(id: Scenario) {
  return {
    id,
    task: id === 'rainlog' ? rainTask : task,
    tools: id !== '01',
    project: id !== '02',
    noise: id === '03',
    tail: false,
    budget: id === '04' ? 1450 : 6000,
    approve: id !== '05',
    conflict: id === '06',
    repeat: id === '07',
    rounds: id === '07' ? 4 : 12,
    maxCalls: 32,
    interrupt: id === '08',
    live: false,
  }
}
export type Config = ReturnType<typeof config>
