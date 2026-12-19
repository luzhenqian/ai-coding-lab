import { getUser } from './user.ts'

export function greet(id: string) {
  return '你好，' + getUser(id)
}
