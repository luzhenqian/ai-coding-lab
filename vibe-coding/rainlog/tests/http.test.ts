import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { createBlog } from '../src/server.ts';
import { DEMO_NOW } from '../src/config.ts';
import { origin } from '../scripts/cases.ts';

test('H01 · 通过本地 HTTP 验证 HTML、CSS、XML、HEAD、拒绝写入和项目隔离',async t=>{
  let now=Date.parse(DEMO_NOW);
  const server=createBlog(origin,()=>now);
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>{server.closeAllConnections();server.close();});
  const addr=server.address();
  assert.ok(addr && typeof addr!=='string');
  const get=(path:string,method='GET')=>fetch('http://127.0.0.1:'+addr.port+path,{method,redirect:'manual'});
  for(const [path,code,type] of [
    ['/',200,'text/html'],['/site.css',200,'text/css'],['/rss.xml',200,'application/rss+xml'],
    ['/sitemap.xml',200,'application/xml'],['/p/letter-v1',308,'text/plain'],
    ['/vault/index.md',404,'text/html'],['/posts/09-draft.md',404,'text/html'],
    ['/tag/%E0%A4',404,'text/html'],['/p/tomorrow',404,'text/html']
  ] as const){
    const r=await get(path);
    assert.equal(r.status,code);
    assert.ok(r.headers.get('content-type')?.startsWith(type));
    assert.equal(r.headers.get('cache-control'),'no-store');
    await r.text();
  }
  const head=await get('/p/letter-to-lin','HEAD');
  assert.equal(await head.text(),'');
  assert.equal(head.headers.get('x-robots-tag'),'noindex, nofollow');
  assert.equal((await get('/','POST')).status,405);
  now=Date.parse('2026-12-15T08:00:00+08:00');
  assert.equal((await get('/p/tomorrow')).status,200);
});
