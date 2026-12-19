import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'

// 只提供一个固定页面，不暴露 CLI、文件浏览或模型接口。
const port = Number(process.env.PORT ?? 4177)
createServer((req, res) => {
  if (req.method !== 'GET' || req.url !== '/') {
    res.writeHead(404).end()
    return
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' })
  res.end(readFileSync(new URL('index.html', import.meta.url)))
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port))
