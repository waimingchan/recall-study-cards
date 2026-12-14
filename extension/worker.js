chrome.runtime.onInstalled.addListener(()=>chrome.contextMenus.create({id:'card',title:'Make a study card with Recall',contexts:['selection']}))
const editor=chrome.runtime.getURL('index.html')
let opening=Promise.resolve()
function showEditor(statement='',url=''){
 const open=async()=>{
 const windows=await chrome.windows.getAll({populate:true,windowTypes:['popup']})
 const {editorTab,editorWindow}=await chrome.storage.session.get(['editorTab','editorWindow'])
 const existing=windows.find(w=>w.id===editorWindow||w.tabs?.some(t=>t.id===editorTab||[t.url,t.pendingUrl].some(u=>u?.split('#')[0]===editor)))
 if(existing){
 if(existing.state==='minimized')await chrome.windows.update(existing.id,{state:'normal'})
 await chrome.windows.update(existing.id,{focused:true})
 if(statement||url){
 for(let n=0;n<12;n++){
 try{
 const ok=await chrome.runtime.sendMessage({type:'selection',windowId:existing.id,statement,url})
 if(ok)break
 }catch{}
 await new Promise(resolve=>setTimeout(resolve,100))
 }
 }
 return
 }
 const key=crypto.randomUUID()
 await chrome.storage.session.set({[key]:{statement,url}})
 const created=await chrome.windows.create({type:'popup',width:595,height:895,url:editor+'#'+key})
 await chrome.storage.session.set({editorWindow:created.id,editorTab:created.tabs?.[0]?.id??-1})
 }
 opening=opening.then(open,open)
 return opening
}
chrome.contextMenus.onClicked.addListener(i=>showEditor(i.selectionText,i.pageUrl||i.frameUrl))
chrome.action.onClicked.addListener(tab=>showEditor('',tab.url))

import {capture} from './quick.js'
import {levels} from './core.js'
function selection(){
 const el=document.activeElement
 if(el?.type==='password')return ''
 if(el&&(el.tagName==='TEXTAREA'||el.tagName==='INPUT')&&el.selectionStart!=null)
 return el.value.slice(el.selectionStart,el.selectionEnd).trim().slice(0,3501)
 return window.getSelection()?.toString().trim().slice(0,3501)||''
}
import {toast} from './notice.js'
async function badge(tabId,text,title){
 await chrome.action.setBadgeText({tabId,text})
 await chrome.action.setTitle({tabId,title})
}
chrome.commands.onCommand.addListener(async(command,tab)=>{
 const index=['quick-1','quick-2','quick-3'].indexOf(command)
 if(index<0)return
 tab??=(await chrome.tabs.query({active:true,currentWindow:true}))[0]
 if(!tab?.id)return
 const tabId=tab.id,id=crypto.randomUUID()
 const {theme,notices=true,instant,links}=await chrome.storage.local.get({theme:{hue:266},notices:true})
 let documentId
 const notify=async(title,detail,state)=>{
 if(!notices){
 if(state==='error')await badge(tabId,'!',title+' · '+detail).catch(()=>{})
 return
 }
 try{await chrome.scripting.executeScript({target:{tabId,documentIds:[documentId]},func:toast,args:[id,title,detail,state,theme]})}
 catch{await badge(tabId,state==='ok'?'✓':'!',title+' · '+detail).catch(()=>{})}
 }
 try{
 const frames=await chrome.scripting.executeScript({target:{tabId,allFrames:true},func:selection})
 documentId=frames.find(f=>f.frameId===0)?.documentId
 const s=frames.find(f=>f.result)?.result
 await badge(tabId,'','Open Recall')
 if(!s)return notify('Highlight text first','Select a statement on this page and try again.','error')
 if(s.length>3500)return notify('Selection too long','Select up to 3,500 characters.','error')
 if(!instant)return notify('Shortcut saving is off','Enable direct saving in Recall Connections or use the right-click editor.','error')
 await notify('Creating '+levels[index]+' card','Generating locally…','busy')
 const timer=setInterval(()=>chrome.runtime.getPlatformInfo(),20000)
 try{await capture(s,index,links?tab.url:null,notify)}finally{clearInterval(timer)}
 }catch(e){
 await notify('Could not create card',documentId?(e.message==='Failed to fetch'?'Start your local model and try again.':e.message.slice(0,110)):'Use a regular webpage where Recall can read selections.','error')
 }
})
