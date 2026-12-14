import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readPosts, parseInstant } from './posts.ts';
import { DEMO_NOW, DEFAULT_PORT } from './config.ts';
import { route } from './router.ts';

export function createBlog(origin:string, clock:()=>number=Date.now){
  const posts=readPosts();
  const css=readFileSync(new URL('../public/site.css',import.meta.url),'utf8');
  return createServer((req,res)=>{
    if(req.method!=='GET' && req.method!=='HEAD'){
      res.writeHead(405,{Allow:'GET, HEAD'}).end();
      return;
    }
    const result=req.url==='/site.css'
      ? {status:200,headers:{'Content-Type':'text/css; charset=utf-8','Cache-Control':'no-store'},body:css}
      : route(req.url??'/',posts,clock(),origin);
    res.writeHead(result.status,result.headers);
    res.end(req.method==='HEAD'?undefined:result.body);
  });
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const port=Number(process.env.PORT??DEFAULT_PORT);
  if(!Number.isInteger(port) || port<1 || port>65535) throw new Error('无效的 PORT');
  const origin='http://127.0.0.1:'+port;
  const fixed=process.argv.includes('--demo')?DEMO_NOW:process.env.BLOG_NOW;
  const time=fixed ? parseInstant(fixed):undefined;
  const server=createBlog(origin,time===undefined?Date.now:()=>time);
  server.listen(port,'127.0.0.1',()=>console.log('雨间 · '+origin+' · '+(fixed??'系统时钟')));
}
