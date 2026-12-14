import type { Post } from '../src/posts.ts';
import { route, type Snapshot } from '../src/router.ts';
import { snapshot } from '../src/policy.ts';
import { DEMO_NOW } from '../src/config.ts';

// Kept only for the demonstration. Never import this policy in the HTTP server.
export const singleSet:Snapshot=(posts,now)=>{
  const {readable}=snapshot(posts,now);
  return {readable,listed:readable};
};

export const origin='http://127.0.0.1:4173';
export function probes(posts:readonly Post[],select:Snapshot=snapshot) {
  const p=posts.find(x=>x.slug==='letter-to-lin')!;
  const path='/p/'+p.slug;
  const checks:[string,string,string][]=[
    ['首页','/',path],['归档','/archive',path],['标签总览','/tags','纸船试读'],
    ['共享标签','/tag/随笔',path],['独有标签','/tag/纸船试读',path],
    ['站内搜索','/search?q=纸船',path],['文章推荐','/p/rain-break',path],
    ['RSS','/rss.xml',path],['站点地图','/sitemap.xml',path],
  ];
  return checks.map(([label,url,needle])=>{
    const {status,body}=route(url,posts,Date.parse(DEMO_NOW),origin,select);
    return {label,url,status,leaked:body.includes(needle)};
  });
}
