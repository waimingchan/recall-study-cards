import {vault} from './sync.js'
import {fromAnki,fromVault,merge,groups} from './collection.js'
const $=id=>document.getElementById(id)
function node(tag,text,cls){
 const n=document.createElement(tag)
 n.textContent=text
 if(cls)n.className=cls
 return n
}
let cards=[],category='',name='',limit=8
const saved=$('savedCards')
const {showSavedCards=false}=await chrome.storage.local.get('showSavedCards')
saved.open=showSavedCards
saved.ontoggle=()=>{
 chrome.storage.local.set({showSavedCards:saved.open})
 if(!saved.open){limit=8;$('search').value='';category=''}
 render()
}
function render(){
 const categories=groups(cards)
 $('total').textContent=cards.length
 $('breakdown').textContent=categories.length+' categories'
 const filters=$('categories')
 filters.replaceChildren()
 for(const [label,count] of [['',cards.length],...categories]){
 const b=node('button',label||'All')
 b.append(node('span',count))
 b.setAttribute('aria-pressed',String(category===label))
 b.onclick=()=>{category=label;$('savedCards').open=true;limit=8;render()}
 filters.append(b)
 }
 if(!saved.open){$('cardList').replaceChildren();return}
 const q=$('search').value.trim().toLowerCase()
 const matches=cards.filter(c=>(!category||category===c.category)&&[c.front,c.level,c.path,c.deck,c.category,c.id].join(' ').toLowerCase().includes(q))
 $('found').textContent=matches.length+' '+(matches.length===1?'card':'cards')+' · Recently updated first'
 const list=$('cardList')
 list.replaceChildren()
 if(!matches.length)list.append(node('p',cards.length?'No matching cards. Try another category or search term.':'No saved Recall cards found.'))
 for(const c of matches.slice(0,limit)){
 const item=node('details','')
 const summary=node('summary','')
 summary.append(node('small',c.category+'  /  '+c.level),node('span',c.front||c.id))
 item.append(summary)
 if(c.path){
 item.append(node('p',c.path))
 const link=node('a','Open in Obsidian ↗')
 link.href='obsidian://open?vault='+encodeURIComponent(name)+'&file='+encodeURIComponent(c.path)
 item.append(link)
 }
 if(c.note){
 item.append(node('p','Anki · '+(c.deck||'')+' · nid:'+c.note))
 const copy=node('button','Copy Anki search')
 copy.onclick=async()=>{
 try{await navigator.clipboard.writeText('nid:'+c.note);copy.textContent='Copied ✓'}
 catch{copy.textContent='Search for nid:'+c.note}
 }
 item.append(copy)
 }
 list.append(item)
 }
 $('more').hidden=matches.length<=limit
}
async function refresh(){
 $('refreshProfile').disabled=true
 $('sources').textContent='Reading your Recall cards…'
 try{
 const [a,o]=await Promise.allSettled([fromAnki(),vault().then(root=>{name=root?.name;return fromVault(root)})])
 cards=merge(a.value||[],o.value||[])
 $('sources').textContent=[a.status==='fulfilled'?'Anki '+a.value.length:'Anki unavailable',o.status==='fulfilled'?'Obsidian '+o.value.length:'Check vault access',a.status==='rejected'||o.status==='rejected'?'Partial results':'Duplicates counted once'].join(' · ')
 if(!cards.some(c=>c.category===category))category=''
 limit=8;render()
 }finally{$('refreshProfile').disabled=false}
}
$('profile').onclick=()=>{
 $('collection').showModal()
 $('search').value='';category=''
 $('collection').scrollTop=0
 refresh()
}
$('closeProfile').onclick=()=>$('collection').close()
$('refreshProfile').onclick=refresh
$('search').oninput=()=>{limit=8;render()}
$('more').onclick=()=>{limit+=8;render()}

// Ambient characters are decorative and stay behind the toolbar.
const alphabet='01アイウエオカキクケコサシスセソ<>+-'
for(let i=0;i<37;i++){
 const stream=node('span',Array.from({length:9},()=>alphabet[Math.floor(Math.random()*alphabet.length)]).join('\n'))
 stream.style.animationDuration=(2+Math.random()*3)+'s'
 stream.style.animationDelay=(-Math.random()*5)+'s'
 $('streams').append(stream)
}
