import { AUTHOR, BLURB, BLOG_NAME, FEED_LIMIT } from './config.ts';
import { related, shanghaiDate, tagCounts } from './discovery.ts';
import { esc, renderBody } from './markup.ts';
import type { Post } from './posts.ts';

const link=(p:Post)=>'/p/'+p.slug;
const tagHref=(tag:string)=>'/tag/'+encodeURIComponent(tag);
const tags=(p:Post,known?:Set<string>)=>p.tags.map(t=>known && !known.has(t)?esc(t):`<a href="${tagHref(t)}">${esc(t)}</a>`).join('<i>/</i>');
const meta=(p:Post,known?:Set<string>)=>`<div class="meta"><time>${shanghaiDate(p.instant).replaceAll('-','.')}</time>${tags(p,known)}</div>`;

function landscape(){
  const lines:string[]=[];
  for(let i=0;i<68;i++) {
    const y=i*3.3;
    lines.push(`<path d="M-20 ${110+y} C90 ${10+y*1.2} 160 ${235-y*.08} 265 ${126+y*.84} S390 ${124+y} 480 ${30+y*1.5}"/>`);
  }
  return `<svg class="art" aria-hidden="true" viewBox="0 0 440 240" preserveAspectRatio="xMidYMid slice">
    <rect width="440" height="240" fill="#15463f"/><circle cx="305" cy="68" r="32" fill="#f2ad67"/>
    <g fill="none" stroke="#b7d9bf" stroke-width=".85" opacity=".72">${lines.join('')}</g>
  </svg>`;
}

export function page(title:string, main:string, q='', hidden=false, canonical='') {
  return `<!doctype html><html lang="zh-CN"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${esc(title)} · ${BLOG_NAME}</title>
    ${hidden?'<meta name="robots" content="noindex, nofollow">':''}
    ${canonical?`<link rel="canonical" href="${esc(canonical)}">`:''}
    <link rel="stylesheet" href="/site.css"><link rel="alternate" type="application/rss+xml" href="/rss.xml">
    </head><body><header><div class="bar">
    <a class="brand" href="/"><b>雨间</b><span>RAINLOG</span></a>
    <nav><a href="/">文章</a><a href="/archive">归档</a><a href="/tags">标签</a><a href="/rss.xml">RSS ↗</a></nav>
    <form role="search" action="/search"><input name="q" type="search" value="${esc(q)}" aria-label="搜索文章" placeholder="搜索文章"><button aria-label="提交搜索">↗</button></form></div></header>
    <main>${main}</main><footer>${AUTHOR} · ${BLOG_NAME}<a href="#top">回到顶部 ↑</a></footer></body></html>`;
}
export function rows(posts:readonly Post[]) {
  return posts.map(p=>`<section class="row">${meta(p)}<h2><a href="${link(p)}">${esc(p.title)}</a></h2><p>${esc(p.summary)}</p></section>`).join('') ||
    '<p class="empty">没有找到文章。试试更短的词，或<a href="/">回到首页</a>。</p>';
}
export function home(listed:readonly Post[]){
  const [p,...rest]=listed;
  const lead=p ? `<section class="lead"><div><div class="kicker">最新文章 &nbsp; / &nbsp; ${shanghaiDate(p.instant)}</div>
    <h1><a href="${link(p)}">${esc(p.title)}</a></h1><p>${esc(p.summary)}</p><a class="go" href="${link(p)}">阅读全文 &nbsp; ↗</a></div>${landscape()}</section>`:'';
  return page('文章',`<p class="slogan">${AUTHOR} 的技术手记 <span> / </span> ${BLURB}</p>${lead}
    <div class="sectionhead">此前发布 <span>${rest.length} 篇</span></div>${rest.length || !p ? rows(rest) : ''}`);
}

export function article(p:Post, listed:readonly Post[], origin:string) {
  const more=related(listed,p);
  const secret=p.visibility==='unlisted';
  const label=secret?'<span class="notice">仅凭链接可读 · 转发后其他人也能打开</span>':'';
  return page(p.title, `<article><a href="/" class="back">← 所有文章</a>${label}
    <h1>${esc(p.title)}</h1>${meta(p, new Set(tagCounts(listed).keys()))}<div class="text">${renderBody(p.body)}</div>
    ${more.length?'<div class="sectionhead">接着读</div>'+rows(more):''}</article>`,
    '', secret, origin+link(p));
}
export function archive(listed:readonly Post[]) {
  let month='';
  return page('归档','<h1>按月归档</h1>'+listed.map(p=>{
    const date=shanghaiDate(p.instant);
    const head=month===date.slice(0,7)?'':'<h2 class="month">'+date.slice(0,7)+'</h2>';
    month=date.slice(0,7);
    return head+`<a class="archive" href="${link(p)}"><time>${date.slice(-2)} 日</time>${esc(p.title)}</a>`;
  }).join(''));
}
export function topicIndex(listed:readonly Post[]) {
  return page('标签','<h1>按标签浏览</h1><div class="topics">'+[...tagCounts(listed)].map(([t,n])=>
    `<a href="${tagHref(t)}">${esc(t)}<small>${n}</small></a>`).join('')+'</div>');
}
export function rss(listed:readonly Post[], origin:string) {
  const items=listed.slice(0,FEED_LIMIT).map(p=>`<item><title>${esc(p.title)}</title>
    <link>${esc(origin+link(p))}</link><guid isPermaLink="true">${esc(origin+link(p))}</guid>
    <description>${esc(p.summary)}</description><pubDate>${new Date(p.instant).toUTCString()}</pubDate></item>`);
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel>
    <title>${BLOG_NAME}</title><link>${esc(origin)}/</link><description>${BLURB}</description>
    ${items.join('\n')}</channel></rss>`;
}
export function sitemap(listed:readonly Post[], origin:string) {
  const paths=['/','/archive','/tags',...[...tagCounts(listed).keys()].map(tagHref),...listed.map(link)];
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
    ${paths.map(p=>'<url><loc>'+esc(origin+p)+'</loc></url>').join('\n')}</urlset>`;
}
