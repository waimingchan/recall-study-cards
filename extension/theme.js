import {toast} from './notice.js'
const $=id=>document.getElementById(id)
const {theme,notices=true}=await chrome.storage.local.get({theme:{hue:266},notices:true})
$('notices').checked=notices
$('notices').onchange=()=>chrome.storage.local.set({notices:$('notices').checked})
let current=theme
function apply(hue,matrix=false,save=true){
 current={hue,matrix}
 const root=document.documentElement
 root.style.setProperty('--h',hue)
 root.classList.toggle('matrix',matrix)
 $('hue').value=hue
 $('degrees').textContent=matrix?'Matrix':hue+'°'
 for(const b of document.querySelectorAll('[data-hue]')){
 b.setAttribute('aria-pressed',String(+b.dataset.hue===hue&&matrix===(b.id==='matrix')))
 }
 if(save)chrome.storage.local.set({theme:current})
}
apply(theme.hue,!!theme.matrix,false)
$('appearance').onclick=()=>{
 $('palette').hidden=!$('palette').hidden
 $('appearance').setAttribute('aria-expanded',String(!$('palette').hidden))
 if(!$('palette').hidden)$('config').hidden=true
}
$('settings').addEventListener('click',()=>{
 $('palette').hidden=true
 $('appearance').setAttribute('aria-expanded','false')
})
for(const b of document.querySelectorAll('[data-hue]'))b.onclick=()=>apply(+b.dataset.hue,b.id==='matrix')
$('hue').oninput=e=>apply(+e.target.value)
$('preview').onclick=()=>toast('preview','Notice preview','Anki ✓  Computer Science::Python\nObsidian ✓  Vault/Recall/Computer Science/Python/List slicing · Simple · sample.md','ok',current)
