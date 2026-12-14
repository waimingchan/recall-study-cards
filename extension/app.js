import {remote,complete} from './provider.js'
import {library,remember,forget,choose,personalized,revision} from './tutor.js'
import {levels,hints,source,cleanTags,cardId,route} from './core.js'
import {anki,sync,vault,write} from './sync.js'
const $=id=>document.getElementById(id), val=id=>$(id).value.trim(), say=s=>$('status').textContent=s
const buttons=[...document.querySelectorAll('nav button')]
const fields=['front','back','tags','topic'],drafts=[]
const historyByLevel=[]
let controller,level=0,root=await vault(),busy=false
const key=location.hash.slice(1),src=(await chrome.storage.session.get(key))[key]||{}
const prefs=['server','model','instant','links','deck','anki','obs']
const stored=await chrome.storage.local.get(prefs)
for(const id of prefs){
 const prop=$(id).type==='checkbox'?'checked':'value'
 if(id in stored)$(id)[prop]=stored[id]
 $(id).onchange=()=>chrome.storage.local.set({[id]:$(id)[prop]})
}
const session=await chrome.storage.session.get('localKey')
$('key').value=session.localKey||''
$('key').onchange=()=>chrome.storage.session.set({localKey:val('key')})
await chrome.storage.local.remove('key')
$('url').value=stored.links?source(src.url):''
function path(){
 try{$('path').textContent='Recall / '+route(val('deck'),val('topic')||val('tags')).join(' / ')}
 catch(e){$('path').textContent=e.message}
}
for(const id of ['topic','tags','deck'])$(id).oninput=path
$('statement').value=src.statement||''
$('vault').textContent=root?.name||'No vault selected'
$('settings').onclick=()=>$('config').hidden=!$('config').hidden
function lock(on){
 busy=on
 for(const el of document.querySelectorAll('input,textarea,button,select'))el.disabled=on
}
function task(fn){return async()=>{
 if(busy)return
 lock(true)
 try{await fn()}catch(e){say(e.message==='Failed to fetch'?'Local server unavailable. Check Connections and start the selected service.':e.message)}
 finally{lock(false);controller=null;$('cancel').hidden=true}
}}
$('folder').onclick=task(async()=>{
 const dir=await showDirectoryPicker({mode:'readwrite'})
 await vault(dir);root=dir;$('vault').textContent=root.name;say('Vault connected.')
})
async function api(path,body,provider){
 if(provider)return complete(provider,body,AbortSignal.any([AbortSignal.timeout(90000),controller.signal]))
 if(!['18088','1234','11434'].includes(val('server')))throw Error('Select a local server.')
 const headers={'Content-Type':'application/json'}
 if(val('server')==='18088'&&val('key'))headers.Authorization='Bearer '+val('key')
 const r=await fetch('http://127.0.0.1:'+val('server')+'/v1/'+path,{headers,method:body?'POST':'GET',body:JSON.stringify(body),redirect:'error',signal:AbortSignal.any([AbortSignal.timeout(180000),...(controller?[controller.signal]:[])])})
 const j=await r.json()
 if(!r.ok)throw Error(j.error?.message||'Server error '+r.status)
 return j
}
function list(id,items){$(id).replaceChildren(...items.map(i=>new Option(i,i)))}
async function models(){
 const ids=(await api('models')).data.map(m=>m.id)
 if(!ids.length)throw Error('No models available.')
 list('models',ids);return ids
}
$('refresh').onclick=task(async()=>say((await models()).join(', ')))
$('decks').onclick=task(async()=>{list('names',await anki('deckNames'));say('Decks loaded. Select or type a deck below.')})
function select(l){
 level=l;$('undo').hidden=!historyByLevel[l]?.length;buttons.forEach((b,i)=>b.classList.toggle('active',i===l))
 $('hint').textContent=hints[l]
 fields.forEach((id,i)=>$(id).value=drafts[l]?.[i]||'');path()
}
$('cancel').onclick=()=>controller?.abort()
const generate=task(async(auto=false)=>{
 const s=val('statement')
 if(!s||s.length>3500)throw Error('Use a statement between 1 and 3,500 characters.')
 const provider=await remote()
 if(provider&&auto){say('Online mode. Review the selection and click Generate to send it.');return}
 const example=provider&&!provider.examples?null:choose(await library(),s,level)
 const cache='draft:1.5:'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([s,level,val('server'),val('model'),example]))))).join('-')
 const cached=(await chrome.storage.session.get(cache))[cache]
 if(auto&&cached){drafts[level]=cached;select(level);say('Loaded recent draft. Generate for a fresh version.');return}
 controller=new AbortController()
 $('cancel').hidden=false;$('cancel').disabled=false
 say('Generating '+levels[level].toLowerCase()+(provider?' card online…':' card locally…'))
 const model=provider?.model||val('model')||(val('server')==='18088'?'recall':(await models())[0])
 const j=await api('chat/completions',personalized(s,level,model,example),provider)
 const c=JSON.parse(j.choices[0].message.content)
 if(!c.front||!c.back||!Array.isArray(c.tags))throw Error('Incomplete response. Try generating again.')
 historyByLevel[level]=[]
 drafts[level]=[c.front,c.back,c.tags.join(', '),'']
 if(!provider)chrome.storage.session.set({[cache]:drafts[level]}).catch(()=>{})
 select(level);say(example?'Used a teaching example. Review before saving.':'Review the answer before saving.')
})
$('generate').onclick=()=>generate()
buttons.forEach((b,i)=>b.onclick=()=>{
 if(i===level)return
 drafts[level]=fields.map(val)
 select(i)
 if(!val('front')&&val('statement'))generate(true)
})
$('statement').oninput=()=>{drafts.length=historyByLevel.length=0;$('undo').hidden=true}
$('save').onclick=task(async()=>{
 const tags=cleanTags(val('tags'))
 const url=source(val('url'))
 if(val('url')&&!url)throw Error('Use an http or https source link.')
 if(!val('deck'))throw Error('Enter a parent deck.')
 const parts=route(val('deck'),val('topic')||val('tags'))
 const c={front:val('front'),back:val('back'),statement:val('statement'),deck:parts.join('::'),tags,level:levels[level],url}
 if(!c.front||!c.back||!tags.length||!c.statement||!c.deck)throw Error('Fill in the statement, question, answer, tags and deck.')
 if(!$('anki').checked&&!$('obs').checked)throw Error('Select a destination.')
 const result=[]
 let allowed=false
 if($('obs').checked&&root)try{allowed=await root.requestPermission({mode:'readwrite'})==='granted'}catch{}
 c.id=await cardId(c)
 say('Saving…')
 await navigator.locks.request(c.id,async()=>{
 await Promise.all([ (async()=>{if($('anki').checked)try{
 const id=await sync(c)
 await chrome.storage.local.set({[c.id]:tags})
 result.push('Anki ✓ '+c.deck+' · '+id)
 }catch(e){result.push('Anki failed · '+e.message+' Check AnkiConnect.')}
 })(),(async()=>{if($('obs').checked)try{
 if(!allowed)throw Error('Choose your vault in Connections.')
 result.push('Obsidian ✓ '+(root.name?root.name+'/':'')+'Recall/'+await write(root,c))
 }catch(e){result.push('Obsidian failed · '+e.message)}
 })()])
 })
 if(result.every(x=>/^(Anki|Obsidian) ✓/.test(x))){
 for(const id of ['statement','url',...fields])$(id).value=''
 drafts.length=historyByLevel.length=0;select(0)
 await chrome.storage.session.remove(key)
 setTimeout(()=>$('statement').focus({preventScroll:true}),0)
 }
 say(result.join('\n'))
})
select(0)
if(!await remote()&&val('server')==='18088'&&!val('key')){$('config').hidden=false;say('Enter your local key, then click Generate.')}
else if(src.statement)generate(true)

document.addEventListener('keydown',e=>{
 if($('collection').open)return
 if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();if(!busy)$(val('front')&&val('back')?'save':'generate').click()}
 if(e.key==='Escape'&&controller)controller.abort()
})

if(chrome.commands)chrome.commands.getAll().then(commands=>{
 const keys=commands.filter(x=>x.name.startsWith('quick-')).sort((a,b)=>a.name.localeCompare(b.name))
 const note=document.createElement('p')
 note.textContent=keys.map((k,i)=>levels[i]+' '+(k.shortcut||'unassigned')).join('   ·   ')
 if(keys.some(k=>!k.shortcut))note.textContent+=' — Assign missing keys at chrome://extensions/shortcuts'
 $('config').prepend(note)
 if(keys.some(k=>!k.shortcut))$('config').hidden=false
})

if(chrome.runtime?.onMessage){
 const win=await chrome.windows.getCurrent()
 chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
 if(msg.type!=='selection'||msg.windowId!==win.id)return
 respond(true)
 const dirty=busy||val('statement')||fields.some(val)
 if(!msg.statement){
 if(!dirty)$('url').value=$('links').checked?source(msg.url):''
 return
 }
 const use=()=>{
 if(busy)return
 $('pending').hidden=true
 drafts.length=historyByLevel.length=0
 $('statement').value=msg.statement
 $('url').value=$('links').checked?source(msg.url):''
 select(0)
 generate(true)
 }
 if(!dirty)use()
 else if(msg.statement.trim()!==val('statement')){
 $('pending').hidden=false
 $('use').onclick=use
 $('keep').onclick=()=>$('pending').hidden=true
 $('pending').scrollIntoView({block:'nearest'})
 }
 })
}

async function renderExamples(){
 const entries=await library()
 $('count').textContent='('+entries.length+')'
 const panel=$('examples')
 panel.replaceChildren()
 if(!entries.length){
 panel.textContent='Paste a question and an explanation you like into the card fields, or edit a generated card. Click Excellent before saving.'
 }
 for(const entry of entries){
 const item=document.createElement('details')
 const heading=document.createElement('summary')
 heading.textContent=levels[entry.level]+' · '+entry.front
 const answer=document.createElement('p')
 answer.textContent=entry.back
 const remove=document.createElement('button')
 remove.textContent='Remove example'
 remove.onclick=task(async()=>{
 await forget(entry.id)
 await renderExamples()
 say('Example removed.')
 })
 item.append(heading,answer,remove)
 panel.append(item)
 }
}
$('excellent').onclick=task(async()=>{
 const msg=await remember({front:val('front'),back:val('back'),level,tags:cleanTags(val('tags'))})
 await renderExamples()
 say(msg+' Save card adds it to your study apps.')
})
function rewrite(mode){
 return task(async()=>{
 const card={front:val('front'),back:val('back'),statement:val('statement')}
 if(!card.front||!card.back)throw Error('Add a question and an answer first.')
 if(card.front.length+card.back.length>4000)throw Error('Shorten the question and answer to 4,000 characters or fewer.')
 controller=new AbortController()
 $('cancel').hidden=false;$('cancel').disabled=false
 say(mode==='why'?'Explaining the reasoning…':'Simplifying the answer…')
 const provider=await remote()
 const example=provider&&!provider.examples?null:choose(await library(),card.statement+' '+card.front,level)
 const model=provider?.model||val('model')||(val('server')==='18088'?'recall':(await models())[0])
 const j=await api('chat/completions',revision(card,mode,model,example),provider)
 const next=JSON.parse(j.choices[0].message.content).back
 if(typeof next!=='string'||!next.trim())throw Error('Empty response. Original answer kept.')
 if(next.trim()===card.back){say('The answer is unchanged.');return}
 const history=historyByLevel[level]??=[]
 history.push($('back').value)
 $('back').value=next.trim()
 $('back').scrollTop=0
 $('undo').hidden=false
 say('Answer updated. Undo restores the previous version.')
 })
}
$('simplify').onclick=rewrite('simple')
$('why').onclick=rewrite('why')
$('undo').onclick=()=>{
 const history=historyByLevel[level]
 if(!history?.length)return
 $('back').value=history.pop()
 $('undo').hidden=!history.length
 say('Previous answer restored.')
}
renderExamples().catch(e=>say(e.message))
