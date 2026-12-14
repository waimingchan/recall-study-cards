import {anki} from './sync.js'

export function parseNote(text,path,modified){
 const id=text.match(/^<!-- Recall ([a-f0-9]{20}) -->$/m)?.[1]
 if(!id)return
 const question=text.split('## Question\n')[1]?.split(/\n(?:> \[!success\]- Answer|## Answer)\n/)[0]||''
 const parts=path.split('/').slice(1,-1)
 const level=text.match(/"Recall\/(Simple|Applied|Advanced)"/)?.[1]||'Other'
 const front=question.trim().replace(/^> /gm,'').replaceAll('&lt;','<').replaceAll('&#33;','!').replaceAll('&amp;','&')
 return {id,path,modified,level,front,folder:parts.join('::')}
}
export async function fromVault(root){
 if(!root||await root.queryPermission({mode:'read'})!=='granted')throw Error('Reconnect the vault in Connections.')
 const cards=[]
 async function scan(dir,prefix){
 for await(const [name,item] of dir.entries()){
 const path=prefix+'/'+name
 if(item.kind==='directory')await scan(item,path)
 else if(name.endsWith('.md')){
 const file=await item.getFile()
 const card=parseNote(await file.text(),path,file.lastModified)
 if(card)cards.push(card)
 }
 }
 }
 let base
 try{base=await root.getDirectoryHandle('Recall')}catch(e){if(e.name==='NotFoundError')return [];throw e}
 await scan(base,'Recall')
 return cards
}
export async function fromAnki(){
 const ids=await anki('findNotes',{query:'tag:recall_id_*'})
 const results=[]
 for(let i=0;i<ids.length;i+=100){
 const notes=await anki('notesInfo',{notes:ids.slice(i,i+100)})
 const cards=await anki('cardsInfo',{cards:notes.flatMap(n=>n.cards)})
 const deck=new Map(cards.map(c=>[c.note,c.deckName]))
 for(const n of notes){
 const id=n.tags.find(t=>/^recall_id_[a-f0-9]{20}$/i.test(t))?.slice(10)
 if(!id)continue
 const front=(n.fields?.Front?.value||'').replace(/<[^>]*>/g,' ').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&').trim()
 results.push({id,front,deck:deck.get(n.noteId),note:n.noteId,level:n.tags.find(t=>t.startsWith('Recall::'))?.slice(8),modified:n.mod*1000})
 }
 }
 return results
}
export function merge(notes,files){
 const byId=new Map(notes.map(n=>[n.id,n]))
 for(const f of files){
 const n=byId.get(f.id)
 byId.set(f.id,{...n,...f,modified:Math.max(f.modified,n?.modified||0),front:f.front||n?.front})
 }
 return [...byId.values()].map(c=>({...c,category:(c.folder||c.deck||'Uncategorized').split('::').at(-1),level:c.level||'Other'})).sort((a,b)=>b.modified-a.modified)
}
export function groups(cards){
 const counts=new Map()
 for(const c of cards)counts.set(c.category,(counts.get(c.category)||0)+1)
 return [...counts].sort(([a,x],[b,y])=>y-x||a.localeCompare(b))
}
