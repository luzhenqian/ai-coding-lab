import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getUser } from './user.ts'
import { profile } from './profile.ts'
import { cacheKey } from './cache.ts'
import { greet } from './greet.ts'

test('user.ts / getUser 返回用户对象', () => {
  for (const id of ['u7', 'u42']) assert.deepEqual(getUser(id), { id })
})
test('profile.ts / 链接不变', () => assert.equal(profile('u7'), '/users/u7'))
test('cache.ts / 缓存键不变', () => assert.equal(cacheKey('u8'), 'user:u8'))
test('greet.ts / 问候语不变', () => assert.equal(greet('林'), '你好，林'))
