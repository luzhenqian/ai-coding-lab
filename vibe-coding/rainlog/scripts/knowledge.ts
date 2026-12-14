// Standalone companion to the project's Markdown store. Run from any directory.
import { existsSync, readdirSync, readFileSync, writeFileSync, renameSync, lstatSync, mkdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEMO_NOW } from '../src/config.ts';
import { readPosts } from '../src/posts.ts';
import { snapshot } from '../src/policy.ts';
import { route } from '../src/router.ts';
import { origin, probes, singleSet } from './cases.ts';

const root=fileURLToPath(new URL('../',import.meta.url));
const vault=join(root,'vault');
const excluded=['archive','archived','completed','deprecated','generated','references'];
const [cmd,...args]=process.argv.slice(2);
const local=(p:string)=>relative(root,p).split(sep).join('/');
const read=(p:string)=>readFileSync(p,'utf8');
const unique=(arr:string[])=>[...new Set(arr)];
const list=(dir:string):string[]=>{
  const entries=readdirSync(dir,{withFileTypes:true}).filter(x=>!x.name.startsWith('.'))
    .sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
  const files=entries.filter(x=>x.isFile() && x.name.endsWith('.md')).map(x=>join(dir,x.name));
  return files.concat(entries.filter(x=>x.isDirectory()).flatMap(x=>list(join(dir,x.name))));
};
function info(p:string){
  const raw=read(p);
  const front=raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/)?.[1]??'';
  const title=raw.match(/^# (.+)$/m)?.[1]??'';
  const status=front.match(/^status:\s*(.+)$/m)?.[1]?.trim()??'';
  const active=!local(p).split('/').some(x=>excluded.includes(x)) &&
    !['archived','superseded','deprecated','obsolete','completed'].includes(status);
  return {p,raw,front,title,status,active};
}
const docs=list(vault).map(info);

function find() {
  const history=args.includes('--history');
  const terms=unique(args.filter(t=>t!=='--history').map(t=>t.normalize('NFKC').toLowerCase()));
  if(!terms.length) throw new Error('例：npm run find -- 试读信 RSS');
  const results=docs.filter(d=>d.active || history)
    .map(d=>{
      const head=(d.title+' '+local(d.p)+' '+(d.front.match(/^aliases:.*$/m)?.[0]??'')).normalize('NFKC').toLowerCase();
      const body=d.raw.normalize('NFKC').toLowerCase();
      const score=terms.reduce((n,t)=>n+Number(body.includes(t))+5*Number(head.includes(t)),0);
      return {...d,score};
    }).filter(d=>d.score).sort((a,b)=>b.score-a.score);
  for(const d of results.slice(0,6)) console.log(local(d.p)+'  ·  '+d.title+'  ['+(d.status||'generated')+']');
  if(!results.length) console.log('没有命中。试试别名、路径或函数名。');
}

function catalog() {
  const rows=docs.filter(d=>d.active && local(d.p)!=='vault/index.md').map(d=>{
    const key=local(d.p).slice(6);
    const label=key.replace(/[^\p{L}\p{N}_. /-]/gu,'_');
    const url=key.split('/').map(s=>encodeURIComponent(s).replace(/[!'()*]/g,c=>'%'+c.charCodeAt(0).toString(16).toUpperCase())).join('/');
    return `- [${label}](../${url})`;
  });
  return ['<!-- project-vault catalog v1 -->','# 主题目录','','由 Project Vault 生成。手写导航保留在主索引中。','',...rows,''].join('\n');
}

function results(){
  const posts=readPosts();
  const now=Date.parse(DEMO_NOW);
  const {readable,listed}=snapshot(posts,now);
  const output=[
    '<!-- rainlog checks v1 -->','# 演示时钟下的路由实测','',
    '由 [knowledge.ts](../../scripts/knowledge.ts) 直接执行 [route](../../src/router.ts) 生成。运行 `npm run vault:sync` 刷新，勿手改。','',
    `时钟 ${DEMO_NOW}。原稿 ${posts.length} 篇，可读 ${readable.length} 篇，公开 ${listed.length} 篇。`,'',
    '## 当前样本','','| 短名 | 状态 | 分发 | 详情 | 公开清单 |','| --- | --- | --- | --- | --- |'
  ];
  for(const p of posts) {
    const r=route('/p/'+p.slug,posts,now,origin);
    output.push(`| ${p.slug} | ${p.state} | ${p.visibility} | ${r.status} | ${listed.includes(p)?'进入':'排除'} |`);
  }
  output.push('','## 试读信回放','','「检出」表示响应出现了试读地址或专属标签。状态码 200 也可能是正确的空搜索结果。','',
    '| 入口 | 请求 | 当前状态码 | 单集合 | 当前逻辑 |','| --- | --- | --- | --- | --- |');
  const old=probes(posts,singleSet);
  for(const [i,r] of probes(posts).entries()) {
    output.push(`| ${r.label} | ${r.url} | ${r.status} | ${old[i].leaked?'检出':'未检出'} | ${r.leaked?'检出':'未检出'} |`);
  }
  output.push('','[原始试验](../notes/experiments/017-baseline.md) · [现行规则](../project/domains/visibility.md)','');
  return output.join('\n');
}
function managed(){
  return new Map([['catalog.md',catalog()],['observations.md',results()]]);
}
function sync(){
  const dir=join(vault,'generated');
  if(lstatSync(vault).isSymbolicLink() || (existsSync(dir)&&lstatSync(dir).isSymbolicLink())) throw new Error('拒绝跟随知识库软链接');
  mkdirSync(dir,{recursive:true});
  for(const [file,body] of managed()) {
    const p=join(dir,file);
    if(existsSync(p)){
      if(lstatSync(p).isSymbolicLink() || read(p).split('\n')[0]!==body.split('\n')[0]) throw new Error('保留未托管文件 '+file);
      if(read(p)===body) continue;
    }
    const temp=p+'.'+process.pid+'.tmp';
    writeFileSync(temp,body,{encoding:'utf8',flag:'wx'});
    renameSync(temp,p);
    console.log('刷新 '+local(p));
  }
}
function check(){
  const errors:string[]=[];
  const seen=new Map<string,string>();
  const edges=new Map<string,string[]>();
  let checked=0;
  for(const [name,body] of managed()) {
    const p=join(vault,'generated',name);
    if(!existsSync(p) || read(p)!==body) errors.push('需重新生成 '+local(p));
  }
  const pages=list(vault).map(info);
  for(const d of pages.concat(['README.md','AGENTS.md','CLAUDE.md','src/AGENTS.md','posts/AGENTS.md'].map(f=>info(join(root,f))))){
    const path=local(d.p);
    if(!d.title) errors.push('缺少 H1 '+path);
    if(seen.has(d.title)) errors.push('重复标题 '+path+' 和 '+seen.get(d.title));
    seen.set(d.title,path);
    if(path.startsWith('vault/') && !path.startsWith('vault/generated/') && !d.status)
      errors.push('缺少状态 '+path);
    const verified=d.front.match(/^last_verified:\s*(.+)$/m)?.[1];
    if(verified){
      const ts=Date.parse(verified+'T00:00:00+08:00');
      if(!Number.isFinite(ts)) errors.push('无效核验日期 '+path);
      else if(d.active && Date.now()-ts>180*86400000) console.warn('待复核（超过 180 天） '+path);
    }
    const text=d.raw.replace(/```[\s\S]*?```|`[^`\n]*`/g,'');
    const refs=[...text.matchAll(/\[[^\]\n]*\]\(([^)\s]+)\)/g)].map(m=>[dirname(d.p),m[1]]);
    for(const m of d.front.matchAll(/^  - ([\w./-]+)$/gm)) refs.push([root,m[1]]);
    const links:string[]=[];
    for(const [base,ref] of refs){
      if(/^https?:|^#/.test(ref)) continue;
      const to=resolve(base,decodeURIComponent(ref.split(/[?#]/)[0]));
      if(local(to).startsWith('../') || !existsSync(to)) errors.push('断链 '+path+' → '+ref);
      else {checked++;links.push(local(to));}
    }
    edges.set(path,links);
  }
  // The hand-written route must work even if the generated catalog is removed.
  const found=new Set<string>();
  const visit=(k:string)=>{
    if(found.has(k))return;
    found.add(k);
    if(k==='vault/generated/catalog.md') return;
    for(const next of edges.get(k)??[])visit(next);
  };
  visit('vault/index.md');
  for(const p of pages) if(!found.has(local(p.p))) errors.push('无手写入口 '+local(p.p));
  if(errors.length) {console.error(errors.join('\n'));process.exitCode=1;}
  else console.log(`通过 · ${pages.length} 篇 Vault 文档 · ${checked} 个本地引用 · 手写导航可达 · 生成结果一致`);
}

if(cmd==='find') find();
else if(cmd==='sync'||cmd==='check') {
  if(cmd==='sync') sync();
  check();
} else throw new Error('只支持 find / sync / check');
