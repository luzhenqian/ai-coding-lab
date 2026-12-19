import { getUser } from './user.ts'

export function profile(id: string) {
  return '/users/' + getUser(id)
}
