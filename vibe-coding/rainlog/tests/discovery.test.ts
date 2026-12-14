import test from 'node:test';
import assert from 'node:assert/strict';
import { readPosts } from '../src/posts.ts';
import { DEMO_NOW, FEED_LIMIT } from '../src/config.ts';
import { snapshot } from '../src/policy.ts';
import { normalize, shanghaiDate, search } from '../src/discovery.ts';
import { route } from '../src/router.ts';
import { origin } from '../scripts/cases.ts';

const posts=readPosts();
const now=Date.parse(DEMO_NOW);
const {listed,readable}=snapshot(posts,now);
const get=(url:string)=>route(url,posts,now,origin);

test('D01 · 固定样本的可读、可发现集合与顺序',()=>{
  assert.equal(posts.length,9);
  assert.equal(readable.length,7);
  assert.deepEqual(listed.map(p=>p.slug),['small-index','one-clock','old-link','short-report','tiny-search','rain-break']);
});
test('D02 · 搜索支持全角、空白和跨字段 AND，正文不在索引中',()=>{
  assert.equal(normalize('  ＡＩ　 工程  '),'ai 工程');
  assert.deepEqual(search(listed,' ＡＩ 工程 ').map(p=>p.slug),['small-index']);
  assert.equal(search(listed,'上下文不存在词').length,0);
  assert.equal(search(listed,'搜索框旁边').length,0); // 正文命中，标题摘要标签不命中
  assert.deepEqual(search(listed,' '),listed);
  assert.match(get('/search?q=%3Cem%3E').body,/&lt;em&gt;/);
});
test('D03 · 东八区跨月与 GMT 订阅时间表达同一时刻',()=>{
  assert.equal(shanghaiDate(Date.parse('2026-11-30T16:05:00Z')),'2026-12-01');
  const html=get('/archive').body;
  assert.ok(html.indexOf('2026-12</h2>')<html.indexOf('/p/one-clock'));
  assert.ok(html.indexOf('/p/one-clock')<html.indexOf('2026-11</h2>'));
  assert.match(get('/rss.xml').body,/Mon, 30 Nov 2026 16:05:00 GMT/);
});
test('D04 · 同时发布以 slug 升序消除磁盘顺序影响',()=>{
  const pair=['zulu','alpha'].map(slug=>({...listed[0],slug,aliases:[]}));
  assert.deepEqual(snapshot(pair,now).listed.map(p=>p.slug),['alpha','zulu']);
});
test('D05 · RSS 截断到 20 条，站点地图保留全部正名，转义标题',()=>{
  const many=Array.from({length:24},(_,i)=>({...listed[0],slug:'post-'+String(i).padStart(2,'0'),
    title:'笔 & 纸 <记录>', aliases:[],instant:now-i}));
  const feed=route('/rss.xml',many,now,origin).body;
  const map=route('/sitemap.xml',many,now,origin).body;
  assert.equal(FEED_LIMIT,20);
  assert.equal(feed.match(/<item>/g)?.length,20);
  assert.ok(feed.includes('笔 &amp; 纸 &lt;记录&gt;'));
  assert.ok(feed.includes('/p/post-19') && !feed.includes('/p/post-20'));
  assert.ok(map.includes('/p/post-23'));
  assert.ok(!get('/sitemap.xml').body.includes('project-map'));
});
test('D06 · 访客请求旧链接只跳转一次，站内索引使用正名',()=>{
  assert.equal(get('/p/project-map').headers.Location,'/p/small-index');
  assert.equal(get('/p/small-index').status,200);
  assert.ok(get('/rss.xml').body.includes(origin+'/p/small-index'));
  assert.ok(!get('/rss.xml').body.includes('/p/project-map'));
});
test('D07 · 仅链接详情保留专属标签文本，不制造指向 404 的标签链接',()=>{
  const html=get('/p/letter-to-lin').body;
  assert.ok(html.includes('纸船试读'));
  assert.ok(!html.includes('/tag/'+encodeURIComponent('纸船试读')));
  assert.ok(html.includes('/tag/'+encodeURIComponent('随笔')));
});
test('D08 · 总览、搜索和分发不暴露草稿或预约标题',()=>{
  for(const path of ['/','/tags','/tag/随笔','/archive','/rss.xml','/sitemap.xml','/search?q=']){
    const body=get(path).body;
    assert.doesNotMatch(body,/明早寄出|灯塔草稿|\/p\/lighthouse|\/p\/tomorrow|\/p\/letter-to-lin/);
  }
});
test('D09 · 无文章时入口仍可打开',()=>{
  for(const path of ['/','/tags','/archive','/rss.xml','/sitemap.xml','/search'])
    assert.equal(route(path,[],now,origin).status,200);
  assert.equal(route('/p/none',[],now,origin).status,404);
});
