import type { Post } from './posts.ts';

// Evaluate time once per request, then choose the audience for each delivery surface.
export function snapshot(posts: readonly Post[], now: number) {
  const readable = posts.filter(p=>p.state==='ready' && p.instant<=now)
    .sort((a,b)=>b.instant-a.instant || (a.slug<b.slug ? -1 : a.slug>b.slug ? 1 : 0));
  const listed = readable.filter(p=>p.visibility==='public');
  return {readable, listed};
}
