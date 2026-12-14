export function esc(value:string) {
  return value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function inline(text:string) {
  return esc(text).replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>');
}

// Editorial subset: headings, paragraphs, quotes, lists and fenced snippets.
// No raw HTML, embedded scripts, arbitrary links or executable Markdown.
export function renderBody(body:string) {
  const chunks:string[]=[];
  for (const [i,section] of body.split(/^```[^\n]*$/gm).entries()) {
    if (i%2) {
      chunks.push('<pre><code>'+esc(section.trim())+'</code></pre>');
      continue;
    }
    for (const part of section.trim().split(/\n[ \t]*\n/)) {
      if (!part) continue;
      if (part.startsWith('## ')) chunks.push('<h2>'+inline(part.slice(3))+'</h2>');
      else if (part.startsWith('> ')) chunks.push('<blockquote>'+inline(part.slice(2))+'</blockquote>');
      else if (part.startsWith('- ')) {
        chunks.push('<ul>'+part.split('\n').map(x=>'<li>'+inline(x.replace(/^- /,''))+'</li>').join('')+'</ul>');
      } else chunks.push('<p>'+inline(part.replace(/\n/g,' '))+'</p>');
    }
  }
  return chunks.join('\n');
}
