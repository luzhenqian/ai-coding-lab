import type { Call, Result, State } from './types.ts'
import type { Runtime } from './runtime.ts'

// 模型只收到说明和参数结构。校验与执行始终留在宿主进程。
const specs = {
  read: ['读取任务中的源文件（相对路径），编辑前必须先读。', ['path']],
  edit: ['精确替换唯一出现的 before 为 after。只允许项目规范中的变更。', ['path', 'before', 'after']],
  write: ['创建 NOTES.md 记录说明，不可覆盖。', ['path', 'content']],
  bash: ['仅允许命令 node --test，运行当前练习的固定测试。', ['command']],
} satisfies Record<string, [string, string[]]>

export const names = Object.keys(specs)
export function schema(name: string) {
  const [description, required] = specs[name as keyof typeof specs]
  return {
    type: 'function',
    function: {
      name,
      description,
      parameters: {
        type: 'object',
        properties: Object.fromEntries(required.map((k) => [k, { type: 'string' }])),
        required,
        additionalProperties: false,
      },
    },
  }
}

export function validate(call: Call) {
  if (!names.includes(call.name)) return '没有注册这个工具'
  const required = specs[call.name as keyof typeof specs][1]
  const args = call.args
  if (
    !args ||
    Array.isArray(args) ||
    typeof args !== 'object' ||
    Object.keys(args).length !== required.length ||
    required.some((k) => typeof args[k] !== 'string' || !args[k].length || args[k].length > 4096)
  ) {
    return '需要非空字符串参数，不能有额外字段：' + required.join(', ')
  }
  return ''
}

export function dispatch(runtime: Runtime, state: State, call: Call): Result {
  const why = validate(call)
  if (why) return { code: 'invalid', content: why }
  if (!state.config.tools) return { code: 'blocked', content: '工具调用已关闭' }
  const p = call.args as Record<string, string>
  switch (call.name) {
    case 'read':
      return runtime.read(state, p.path)
    case 'edit':
      return runtime.edit(state, p.path, p.before, p.after)
    case 'write':
      return runtime.note(state, p.path, p.content)
    case 'bash':
      return runtime.test(state, p.command)
    default:
      return { code: 'invalid', content: '未知工具' }
  }
}
