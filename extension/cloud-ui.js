import {connect,disconnect,remote} from './provider.js'
const $=id=>document.getElementById(id)
async function refresh(){
 const provider=await remote()
 $('cloudStatus').textContent=provider?'Online · '+new URL(provider.url).hostname+' · '+provider.model:'Local mode'
 $('disconnect').hidden=!provider
 $('cloudOptions').hidden=!!provider
 $('localOptions').hidden=!!provider
 $('cloudHelp').textContent=provider?'Online generation is active for this browser session. Examples '+(provider.examples?'enabled.':'excluded.'):''
}
$('connect').onclick=async()=>{
 try{
 if(!$('consent').checked)throw Error('Confirm the data transfer first.')
 const url=$('endpoint').value.trim()
 await connect(url,$('cloudModel').value.trim(),$('cloudKey').value.trim(),$('shareExamples').checked)
 $('cloudKey').value='';$('consent').checked=false
 await refresh()
 $('status').textContent='Provider configured. Generate a card to test it.'
 }catch(e){$('cloudHelp').textContent=e.message}
}
$('disconnect').onclick=async()=>{
 try{await disconnect()}finally{await refresh()}
}
refresh()
