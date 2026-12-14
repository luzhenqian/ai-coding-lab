import type { Post } from './posts.ts';

export function normalize(input:string) {
  return input.normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
}

export function search(listed:readonly Post[], q:string) {
  const words = normalize(q).split(' ').filter(Boolean);
  return listed.filter(p=>{
    const text=normalize([p.title,p.summary,...p.tags].join(' '));
    return words.every(w=>text.includes(w));
  });
}

export function tagCounts(listed: readonly Post[]) {
  const counts = new Map<string,number>();
  for (const p of listed) for (const tag of p.tags) counts.set(tag, (counts.get(tag)??0)+1);
  return counts;
}

export function related(listed:readonly Post[], post: Post) {
  return listed.filter(p=>p.slug!==post.slug && p.tags.some(t=>post.tags.includes(t))).slice(0,2);
}

export function shanghaiDate(instant:number) {
  return new Date(instant + 8*3600000).toISOString().slice(0,10);
}
