import type { Post } from './posts.ts';
import { snapshot } from './policy.ts';
import { search } from './discovery.ts';
import { esc } from './markup.ts';
import * as view from './views.ts';

export type Result={status:number, headers:Record<string,string>, body:string};
export type Snapshot = typeof snapshot;

function response(body:string, status=200, type='text/html', headers:Record<string,string>={}):Result {
  return {status, headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store',...headers}, body};
}
function notFound(){
  return response(view.page('未找到','<h1>这里没有可读的文章。</h1><a href="/">回到首页 →</a>'),404);
}

export function route(raw:string, posts:readonly Post[], now:number, origin:string, select:Snapshot=snapshot):Result{
  let url:URL;
  try { url=new URL(raw,origin); } catch { return notFound(); }
  const path=url.pathname;
  const {listed, readable}=select(posts,now);
  if(path==='/') return response(view.home(listed));
  if(path==='/archive') return response(view.archive(listed));
  if(path==='/tags') return response(view.topicIndex(listed));
  if(path==='/rss.xml') return response(view.rss(listed,origin),200,'application/rss+xml');
  if(path==='/sitemap.xml') return response(view.sitemap(listed,origin),200,'application/xml');
  if(path==='/search'){
    const q=url.searchParams.get('q')??'';
    const found=search(listed,q);
    return response(view.page('搜索',`<div class="kicker">搜索标题、摘要和标签 · ${found.length} 篇</div>
      <h1>${q.trim()?'“'+esc(q)+'”':'全部文章'}</h1>${view.rows(found)}`,q,true));
  }
  if(path.startsWith('/tag/')){
    let t:string;
    try { t=decodeURIComponent(path.slice(5)); } catch { return notFound(); }
    const posts=listed.filter(p=>p.tags.includes(t));
    return posts.length ? response(view.page(t,`<a href="/tags">← 标签</a><h1>${esc(t)}</h1>${view.rows(posts)}`)) : notFound();
  }
  if(path.startsWith('/p/')){
    const slug=path.slice(3);
    const p=readable.find(p=>p.slug===slug || p.aliases.includes(slug));
    if(!p) return notFound();
    const extra:Record<string,string>=p.visibility==='unlisted' ? {'X-Robots-Tag':'noindex, nofollow'} : {};
    if(p.slug!==slug) return response('',308,'text/plain',{...extra,Location:'/p/'+p.slug});
    return response(view.article(p,listed,origin),200,'text/html',extra);
  }
  return notFound();
}
