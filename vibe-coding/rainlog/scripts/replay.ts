import { readPosts } from '../src/posts.ts';
import { probes,singleSet } from './cases.ts';

const posts=readPosts();
const legacy=probes(posts,singleSet);
const live=probes(posts);
console.table(legacy.map((p,i)=>({入口:p.label,地址:p.url,
  旧逻辑:p.leaked?'检出':'未检出',当前逻辑:live[i].leaked?'检出':'未检出'})));
const count=(cases:typeof legacy)=>cases.filter(x=>x.leaked).length;
console.log('发现样本标记的入口数：'+count(legacy)+' → '+count(live)+' / '+legacy.length);
if(count(live)!==0 || count(legacy)!==legacy.length) process.exitCode=1;
