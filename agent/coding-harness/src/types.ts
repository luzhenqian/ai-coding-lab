import type { Config } from '../experiments/catalog.ts'

export type Owner = 'loop' | 'provider' | 'context' | 'tools' | 'runtime' | 'session'
export type Status =
  | 'verified'
  | 'unverified'
  | 'blocked'
  | 'conflict'
  | 'limit'
  | 'paused'
  | 'no_tools'
  | 'budget'
  | 'error'
  | 'cancelled'
export type Call = { id: string; name: string; args: Record<string, unknown> }
export type Reply = { calls: Call[]; text: string; usage?: { input: number; output: number } }
export type Result = {
  code: 'read' | 'edited' | 'written' | 'passed' | 'failed' | 'blocked' | 'conflict' | 'invalid' | 'error'
  content: string
  detail?: string
}
export type Pair = { call: Call; result: Result }
export type Group = { text: string; pairs: Pair[] }
export type Request = {
  system: string
  task: string
  rules: string
  tools: string[]
  groups: Group[]
  estimate: number
  budget: number
  dropped: number
  memory: string
}
export type Provider = (req: Request, signal?: AbortSignal) => Promise<Reply>
export type Event = {
  owner: Owner
  round: number
  title: string
  detail: string
  // 只在变化时保存投影。回放到某一步时，绝不能偷看未来的结果。
  request?: Request
  ui?: string
}
export type State = {
  config: Config
  round: number
  count: number
  history: Group[]
  files: Record<string, string>
  seen: Record<string, string>
  passedAt: string | null
  interrupted: boolean
}
export type Report = {
  format: 'harness-lab/v1'
  id: string
  task: string
  mode: 'live' | 'offline'
  status: Status
  rounds: number
  calls: number
  events: Event[]
  diff: string
}
