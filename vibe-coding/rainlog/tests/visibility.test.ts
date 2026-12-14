import test from 'node:test';
import assert from 'node:assert/strict';
import { readPosts } from '../src/posts.ts';
import { DEMO_NOW } from '../src/config.ts';
import { snapshot } from '../src/policy.ts';
import { route } from '../src/router.ts';
import { probes, origin } from '../scripts/cases.ts';

const posts=readPosts();
const now=Date.parse(DEMO_NOW);
const get=(path:string,t=now)=>route(path,posts,t,origin);

test('V01 · 仅链接文章可读，九个公开入口均不应泄出标记',()=>{
  assert.equal(get('/p/letter-to-lin').status,200);
  assert.deepEqual(probes(posts).filter(r=>r.leaked).map(r=>r.label),[]);
});
test('V02 · 仅链接详情和别名都携带 noindex，别名直接落在新地址',()=>{
  const letter=get('/p/letter-to-lin');
  assert.match(letter.body,/name="robots" content="noindex, nofollow"/);
  for(const url of ['/p/letter-to-lin','/p/letter-v1','/p/letter-v2']){
    const r=get(url);
    assert.equal(r.headers['X-Robots-Tag'],'noindex, nofollow');
    if(url!=='/p/letter-to-lin'){
      assert.equal(r.status,308);
      assert.equal(r.headers.Location,'/p/letter-to-lin');
    }
  }
});
test('V03 · 草稿和未到点的正名及旧名统一返回与未知地址相同的 404',()=>{
  for(const key of ['lighthouse','beacon','tomorrow','next-issue']){
    assert.deepEqual(get('/p/'+key),get('/p/not-found'));
  }
});
test('V04 · 定时文章在东八区 08:00:00 当刻转为可读且可发现',()=>{
  const edge=Date.parse('2026-12-15T00:00:00Z');
  assert.equal(get('/p/tomorrow',edge-1).status,404);
  assert.equal(get('/p/tomorrow',edge).status,200);
  assert.equal(get('/p/next-issue',edge).status,308);
  for(const url of ['/','/archive','/rss.xml','/sitemap.xml','/search?q=明信片']){
    assert.doesNotMatch(get(url,edge-1).body,/\/p\/tomorrow/);
    assert.match(get(url,edge).body,/\/p\/tomorrow/);
  }
});
test('V05 · 组合表覆盖状态、分发方式和到点与否',()=>{
  for (const state of ['ready','draft'] as const)
    for (const visibility of ['public','unlisted'] as const)
      for (const delta of [-1,0,1]) {
        const {readable,listed}=snapshot([{...posts[0],instant:now+delta,state,visibility}],now);
        const eligible=state==='ready' && delta<=0;
        assert.equal(readable.length,Number(eligible));
        assert.equal(listed.length,Number(eligible && visibility==='public'));
      }
});
test('V06 · 首次打开与仅链接文章共用的标签时，数量只计算公开文章',()=>{
  assert.equal(get('/tag/纸船试读').status,404);
  assert.match(get('/tags').body,/随笔<small>1<\/small>/);
  assert.doesNotMatch(get('/p/rain-break').body,/纸船试读|给林的信/);
  assert.match(get('/p/letter-to-lin').body,/href="\/p\/rain-break"/);
});
