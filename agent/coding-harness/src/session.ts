import { DatabaseSync } from 'node:sqlite'
import type { Event, State } from './types.ts'

// 一个数据库对应一次练习。事件供观察，检查点供恢复，日志按需读取。
export class Session {
  db: DatabaseSync
  constructor(path: string) {
    this.db = new DatabaseSync(path)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY, body TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS checkpoint(id INTEGER PRIMARY KEY CHECK(id=1), body TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS logs(id INTEGER PRIMARY KEY, body TEXT NOT NULL);
    `)
  }
  record(event: Event) {
    this.db.prepare('INSERT INTO events(body) VALUES (?)').run(JSON.stringify(event))
  }
  log(body: string) {
    this.db.prepare('INSERT INTO logs(body) VALUES (?)').run(body)
  }
  events() {
    return this.db
      .prepare('SELECT body FROM events ORDER BY seq')
      .all()
      .map((row) => JSON.parse(String(row.body)) as Event)
  }
  save(state: State) {
    this.db.prepare('INSERT OR REPLACE INTO checkpoint VALUES (1,?)').run(JSON.stringify(state))
  }
  load(): State {
    const row = this.db.prepare('SELECT body FROM checkpoint WHERE id=1').get()
    if (!row) throw Error('没有可恢复的检查点')
    return JSON.parse(String(row.body))
  }
  close() {
    this.db.close()
  }
}
