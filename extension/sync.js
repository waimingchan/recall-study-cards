import {html,markdown,answer} from './core.js'
export async function anki(action,params={}){
 const r=await fetch('http://127.0.0.1:8765',{method:'POST',body:JSON.stringify({action,params,version:6}),signal:AbortSignal.timeout(10000),redirect:'error'})
 const j=await r.json()
 if(j.error)throw Error(j.error)
 return j.result
}
export async function sync(c){
 const tag='recall_id_'+c.id
 const ids=await anki('findNotes',{query:'tag:'+tag})
 if(ids.length>1)throw Error('Several matching notes. Resolve duplicates in Anki.')
 const fields={Front:html(c.front),Back:answer(c)}
 const tags=[...c.tags,'Recall::'+c.level,tag]
 await anki('createDeck',{deck:c.deck})
 if(!ids.length)return anki('addNote',{note:{deckName:c.deck,modelName:'Basic',fields,tags,options:{allowDuplicate:false}}})
 const id=ids[0]
 const [note]=await anki('notesInfo',{notes:ids})
 if(note.modelName!=='Basic')throw Error('Expected a Basic note.')
 await anki('updateNoteFields',{note:{id,fields}})
 await anki('changeDeck',{cards:note.cards,deck:c.deck})
 const old=await chrome.storage.local.get(c.id)
 const remove=(old[c.id]||[]).filter(t=>!tags.includes(t))
 if(remove.length)await anki('removeTags',{notes:ids,tags:remove.join(' ')})
 await anki('addTags',{notes:ids,tags:tags.join(' ')})
 return id
}
export async function vault(value){
 const run=req=>new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
 const open=indexedDB.open('folders',1)
 open.onupgradeneeded=()=>open.result.createObjectStore('handles')
 const db=await run(open)
 const store=db.transaction('handles','readwrite').objectStore('handles')
 try{return await run(value?store.put(value,'vault'):store.get('vault'))}finally{db.close()}
}
async function locate(dir,suffix){
 for await(const [name,item] of dir.entries()){
 if(item.kind==='directory'){
 const hit=await locate(item,suffix)
 if(hit)return hit
 }else if(name.endsWith(suffix))return {dir,file:item}
 }
}
export async function write(root,c){
 const base=await root.getDirectoryHandle('Recall',{create:true})
 const parts=c.deck.split('::')
 let dir=base
 for(const part of parts)dir=await dir.getDirectoryHandle(part,{create:true})
 const suffix=' · '+c.id+'.md'
 const found=await locate(base,suffix)
 const method=c.statement.match(/\b[A-Za-z_$][\w$]*(?:\.[\w$]+)+(?=\()/)?.[0]
 const title=method||c.front.replace(/[^\p{L}\p{N} _-]/gu,' ').replace(/\s+/g,' ').trim()||'Card'
 const name=found?.file.name||Array.from(title).slice(0,48).join('')+' · '+c.level+suffix
 const old=found?await (await found.file.getFile()).text():''
 const marker='<!-- Personal notes -->'
 if(found&&(!old.includes('<!-- Recall '+c.id+' -->')||!old.includes(marker)))throw Error('Unrecognized file. No changes made.')
 const file=await dir.getFileHandle(name,{create:true})
 const moving=found&&!await file.isSameEntry(found.file)
 if((moving||!found)&&(await file.getFile()).size)throw Error('Another file already exists at this path.')
 const stream=await file.createWritable()
 await stream.write(markdown(c)+'\n'+marker+(old?old.slice(old.indexOf(marker)+marker.length):'\n## Personal notes\n'))
 await stream.close()
 if(moving){
 if(!await found.file.isSameEntry(await found.dir.getFileHandle(name))||await (await found.file.getFile()).text()!==old)throw Error('Original changed during move. Both copies retained.')
 await found.dir.removeEntry(name)
 }
 return [...parts,name].join('/')
}
