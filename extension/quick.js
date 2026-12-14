import {remote,complete} from './provider.js'
import {library,choose,personalized} from './tutor.js'
import {levels,source,route,cleanTags,cardId} from './core.js'
import {vault,write,sync} from './sync.js'

export async function generate(statement,index,prefs){
 const port=prefs.server||'18088'
 if(!['18088','1234','11434'].includes(port))throw Error('Check the server in Recall.')
 const headers={'Content-Type':'application/json'}
 if(port==='18088'&&prefs.key)headers.Authorization='Bearer '+prefs.key.trim()
 const call=async(path,body)=>{
 const r=await fetch('http://127.0.0.1:'+port+'/v1/'+path,{headers,method:body?'POST':'GET',body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(180000)})
 if(!r.ok)throw Error('Model server returned '+r.status+'. Check Recall connections.')
 return r
 }
 const provider=await remote()
 const model=provider?.model||prefs.model?.trim()||(port==='18088'?'recall':(await (await call('models')).json()).data[0]?.id)
 if(!model)throw Error('No local model available.')
 const example=provider&&!provider.examples?null:choose(await library(),statement,index)
 const payload=personalized(statement,index,model,example)
 const r=provider?null:await call('chat/completions',{...payload,stream:true})
 let text=''
 if(provider)text=(await complete(provider,payload)).choices[0].message.content
 else if(r.headers.get('content-type')?.includes('application/json')){
 text=(await r.json()).choices[0].message.content
 }else{
 const reader=r.body.pipeThrough(new TextDecoderStream()).getReader()
 let pending=''
 while(true){
 const {value,done}=await reader.read()
 pending+=(value||'')+(done?'\n':'')
 const lines=pending.split('\n')
 pending=lines.pop()
 for(const line of lines){
 if(!line.startsWith('data:'))continue
 const data=line.slice(5).trim()
 if(data&&data!=='[DONE]')text+=JSON.parse(data).choices?.[0]?.delta?.content||''
 }
 if(done)break
 }
 }
 const result=JSON.parse(text)
 const tags=cleanTags(result.tags.join(','))
 const front=result.front.trim(),back=result.back.trim()
 if(!front||!back||!tags.length)throw Error('Incomplete card. Please retry.')
 return {front,back,tags,deck:route(prefs.deck?.trim()||'Computer Science',tags[0]).join('::')}
}

export async function capture(statement,index,url,notify){
 const c={level:levels[index],statement,url:source(url)}
 c.id=await cardId(c)
 const key='quick:'+c.id
 return navigator.locks.request(c.id,async()=>{
 const prefs=await chrome.storage.local.get(['server','model','deck'])
 prefs.key=(await chrome.storage.session.get('localKey')).localKey
 const previous=(await chrome.storage.session.get(key))[key]
 const draft=previous||await generate(statement,index,prefs)
 Object.assign(c,draft)
 await chrome.storage.session.set({[key]:draft})
 await notify('Saving '+c.level+' card',c.deck.replaceAll('::',' › '),'busy')
 const [a,o]=await Promise.allSettled([
 (async()=>{const id=await sync(c);if(!id)throw Error('No note ID');await chrome.storage.local.set({[c.id]:c.tags})})(),
 (async()=>{const root=await vault()
 if(!root||await root.queryPermission({mode:'readwrite'})!=='granted')throw Error('Reconnect vault in Recall')
 return (root.name?root.name+'/':'')+'Recall/'+await write(root,c)})()
 ])
 const ok=a.status==='fulfilled',saved=o.status==='fulfilled'
 if(ok&&saved){
 await chrome.storage.session.remove(key)
 await notify(c.level+' card saved','Anki ✓  '+c.deck+'\nObsidian ✓  '+o.value,'ok')
 }else{
 await notify('Card generated · retry needed',(ok?'Anki ✓  '+c.deck:'Anki failed · check AnkiConnect')+'\n'+(saved?'Obsidian ✓  '+o.value:'Obsidian · '+o.reason.message.slice(0,85)),'error')
 }
 })
}
