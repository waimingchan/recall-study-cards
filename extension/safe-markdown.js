// Render untrusted prose as plain text and preserve standard code fences.
// Avoid interactive blocks, raw HTML, transclusions and note-template syntax.
const languages=new Set('js javascript ts typescript python py java go rust sql html css c cpp csharp ruby bash shell json yaml php swift kotlin r scala text plaintext xml diff'.split(' '))
const literal=s=>s.replace(/[&<>!\[\]{}`\\]/g,ch=>'&#'+ch.charCodeAt(0)+';')
export function formatText(text){
 let fenced=false
 const lines=text.replace(/\r\n?/g,'\n').split('\n').map(line=>{
 if(fenced){
 if(/^\s*```\s*$/.test(line)){fenced=false;return '```'}
 return line.replace(/^(\s*)```/,'$1`\u200b``')
 }
 const open=line.match(/^ {0,3}```([\w+#-]*)\s*$/)
 if(open){fenced=true;const lang=open[1].toLowerCase();return '```'+(languages.has(lang)?lang:'text')}
 return line.split(/(`[^`\n]+`)/g).map((s,i)=>i%2&&!/^`=?\s*(?:=|\$=)/.test(s)?s:literal(s)).join('')
 })
 if(fenced)lines.push('```')
 return lines.join('\n')
}
