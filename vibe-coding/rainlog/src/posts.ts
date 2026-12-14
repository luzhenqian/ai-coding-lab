import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export type Post = Readonly<{
  slug: string;
  title: string;
  summary: string;
  tags: string[];
  aliases: string[];
  state: 'draft' | 'ready';
  visibility: 'public' | 'unlisted';
  publishAt: string;
  instant: number;
  body: string;
}>;

const slugRE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const allowed = new Set(['slug','title','summary','tags','aliases','state','visibility','publishAt']);
// Project instructions are Markdown too. Only these exact basenames are reserved.
const instructions = /^(?:AGENTS(?:\.override)?|CLAUDE(?:\.local)?|README)\.md$/i;
const defaultDir = fileURLToPath(new URL('../posts/', import.meta.url));

export function parseInstant(s: string): number {
  const parts = /^(\d{4})-(\d\d)-(\d\d)T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00))$/.exec(s);
  if (parts) {
    const [y,m,d] = parts.slice(1).map(Number);
    if (y >= 1000 && m>=1 && m<=12 && d>=1 && d<=new Date(Date.UTC(y,m,0)).getUTCDate()) {
      const ms = Date.parse(s);
      if (Number.isFinite(ms)) return ms;
    }
  }
  throw new Error('时间须为有效日期，精确到秒，带 Z 或明确偏移量');
}

// Deliberately small, strict front matter. No implicit dates or nested YAML.
export function parsePost(raw: string): Post {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]+)$/.exec(raw.replace(/\r\n/g, '\n'));
  if (!m || !m[2].trim()) throw new Error('缺少头部或正文');
  const meta = new Map<string,string>();
  for (const line of m[1].split('\n')) {
    const key = line.split(':',1)[0];
    if (!line.includes(':') || !allowed.has(key) || meta.has(key)) {
      throw new Error('未知或重复字段 ' + key);
    }
    meta.set(key, line.slice(key.length+1).trim());
  }
  function get(k:string) {
    const val = meta.get(k);
    if (!val) throw new Error('缺少必填字段 ' + k);
    return val;
  }
  const slug=get('slug'), state=get('state'), visibility=get('visibility');
  const tags=get('tags').split(',').map(x=>x.trim());
  const aliases=meta.get('aliases')?.split(',').map(x=>x.trim()) ?? [];
  const publishAt=get('publishAt');
  if (![slug,...aliases].every(x=>slugRE.test(x))) throw new Error('slug 或 aliases 格式错误');
  if (new Set(tags).size!==tags.length || tags.some(t=>!/^[\p{L}\p{N}.#+-]{1,24}$/u.test(t))) {
    throw new Error('标签为空、含非法字符或重复');
  }
  if (state!=='draft' && state!=='ready') throw new Error('未知 state');
  if (visibility!=='public' && visibility!=='unlisted') throw new Error('未知 visibility');
  return {slug,aliases,title:get('title'),summary:get('summary'),tags,state,visibility,
    publishAt,instant:parseInstant(publishAt),body:m[2].trim()};
}

export function validateCatalog(posts: readonly Post[]) {
  const seen = new Set<string>();
  for (const p of posts) {
    for (const key of [p.slug,...p.aliases]) {
      if (seen.has(key)) throw new Error('路径冲突 ' + key);
      seen.add(key);
    }
  }
}

export function readPosts(dir=defaultDir): Post[] {
  const posts = readdirSync(dir,{withFileTypes:true})
    .filter(f=>f.isFile() && f.name.endsWith('.md') && !instructions.test(f.name))
    .sort((a,b)=>a.name.localeCompare(b.name))
    .map(f=>{
      try { return parsePost(readFileSync(join(dir,f.name),'utf8')); }
      catch (err) { throw new Error(f.name + ' · ' + (err as Error).message); }
    });
  validateCatalog(posts);
  return posts;
}
