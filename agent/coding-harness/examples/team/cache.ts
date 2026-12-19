import { getUser } from './user.ts'

export function cacheKey(id: string) {
  return 'user:' + getUser(id)
}
