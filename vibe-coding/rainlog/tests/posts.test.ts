import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { parseInstant,parsePost,readPosts,validateCatalog } from '../src/posts.ts';
import { renderBody } from '../src/markup.ts';

const raw=readFileSync(new URL('../posts/07-letter.md',import.meta.url),'utf8');
const sample=parsePost(raw);

test('P01 · 多别名、CRLF 和正文',()=>{
  assert.deepEqual(parsePost(raw.replaceAll('\n','\r\n')),sample);
  assert.deepEqual(sample.aliases,['letter-v1','letter-v2']);
  assert.ok(sample.body.startsWith('林，'));
});
test('P02 · 缺字段或错误拼写不得静默公开',()=>{
  for(const text of [raw.replace('visibility: unlisted','visiblity: unlisted'),
    raw.replace('visibility: unlisted\n',''),raw.replace('unlisted','listed'),
    raw.replace('state: ready','state: ready\nstate: draft'),raw.replace('ready','done')]){
    assert.throws(()=>parsePost(text));
  }
});
test('P03 · 必须给定明确时区和存在的日历日期',()=>{
  for(const s of ['2026-02-29T12:00:00Z','2026-12-15T08:00:00','2026-12-15','2026-11-31T10:00:00+08:00'])
    assert.throws(()=>parseInstant(s));
  assert.equal(parseInstant('2024-02-29T08:00:00+08:00'),Date.parse('2024-02-29T00:00:00Z'));
});
test('P04 · 草稿同样预占地址，正名与任一别名不可重复',()=>{
  for(const other of [
    {...sample,aliases:[]}, {...sample,slug:'letter-v1',aliases:[]},
    {...sample,slug:'other',aliases:['letter-to-lin']}, {...sample,slug:'other',aliases:['letter-v1']},
  ]) assert.throws(()=>validateCatalog([sample,{...other,state:'draft'}]),/路径冲突/);
  assert.throws(()=>validateCatalog([{...sample,aliases:[sample.slug]}]),/路径冲突/);
});
test('P05 · 非法路径与重复标签在读取时失败',()=>{
  assert.throws(()=>parsePost(raw.replace('letter-to-lin','Letter/to-lin')),/格式/);
  assert.throws(()=>parsePost(raw.replace('纸船试读','随笔')),/标签/);
  const d=mkdtempSync(join(tmpdir(),'rainlog-'));
  try {
    writeFileSync(join(d,'a.md'),raw);
    writeFileSync(join(d,'b.md'),raw.replace('state: ready','state: invalid'));
    assert.throws(()=>readPosts(d),/b.md.*state/);
  } finally {rmSync(d,{recursive:true,force:true});}
});
test('P06 · Markdown 子集按文本处理原始标签，代码块独立转义',()=>{
  const out=renderBody('## 范围\n\n<strong>原文</strong>\n\n```html\n<b>样例</b>\n```\n\n- 一\n- 二');
  assert.match(out,/<h2>范围<\/h2>/);
  assert.ok(out.includes('&lt;strong&gt;原文&lt;/strong&gt;'));
  assert.ok(out.includes('<code>&lt;b&gt;样例&lt;/b&gt;</code>'));
  assert.ok(out.includes('<li>二</li>'));
});

test('P07 · 保留开发说明不进入文章集合，其他原稿仍要严格校验',()=>{
  const dir=mkdtempSync(join(tmpdir(),'rainlog-editor-'));
  try {
    for(const name of ['AGENTS.md','AGENTS.override.md','CLAUDE.md','CLAUDE.local.md','README.md','readme.md'])
      writeFileSync(join(dir,name),'# 操作说明');
    writeFileSync(join(dir,'good.md'),raw);
    assert.deepEqual(readPosts(dir).map(p=>p.slug),['letter-to-lin']);
    writeFileSync(join(dir,'broken.md'),'# 一份没有头部的原稿');
    assert.throws(()=>readPosts(dir),/broken.md.*缺少头部或正文/);
  } finally {rmSync(dir,{recursive:true,force:true});}
});
