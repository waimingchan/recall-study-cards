// Self-contained for chrome.scripting.executeScript in the isolated world.
export function toast(id,title,detail,state,theme={hue:266}){
 const stack=globalThis.recallNotices??=new Map()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const matrix=theme.matrix,h=theme.hue
 const make=tag=>document.createElement(tag)
 let row=stack.get(id)
 if(row&&(row.h!==h||row.matrix!==matrix)){
 clearTimeout(row.timer);row.host.remove();stack.delete(id);row=null
 }
 if(!row){
 const host=make('div')
 host.style.cssText='all:initial;position:fixed!important;right:18px!important;z-index:2147483647!important;pointer-events:none!important;transition:bottom .3s ease'
 const shadow=host.attachShadow({mode:'closed'})
 const box=make('div'),dot=make('span'),body=make('div'),head=make('strong'),sub=make('div')
 box.setAttribute('role','status')
 box.style.cssText=`position:relative;isolation:isolate;overflow:hidden;display:flex;align-items:center;gap:13px;border:1px solid hsl(${h} 65% 70% / .45);border-radius:17px;padding:16px 19px;background:linear-gradient(120deg,hsl(${h} 48% 24%),hsl(${h} 40% 12%));box-shadow:0 10px 36px #13122540;color:white;font:14px/1.4 system-ui;width:min(390px,76vw)`
 dot.style.cssText='border-radius:50%;font:bold 17px/30px system-ui;text-align:center;width:30px;flex:none;color:#142023'
 sub.style.cssText=`white-space:pre-wrap;color:hsl(${h} 92% 90%);font-size:12px;margin-top:3px;overflow-wrap:anywhere`
 if(matrix){
 Object.assign(box.style,{background:'#010e08',borderColor:'#20cd78',borderRadius:'7px',fontFamily:'Menlo,monospace',color:'#b7ffd0',textShadow:'0 0 9px #22ff7b55',minHeight:'63px'})
 sub.style.color='#68ff9e'
 body.style.minWidth='0'
 const rain=make('div')
 rain.setAttribute('aria-hidden','true')
 rain.style.cssText='position:absolute;inset:0;z-index:-1;overflow:hidden;mask-image:linear-gradient(90deg,#0006,#0002 17%,#0002 72%,#000 97%)'
 const chars='0123456789abcdef<>/{}アイカサシツテナミラワキネ'
 for(let i=0;i<32;i++){
 const col=make('div')
 col.style.cssText=`position:absolute;top:0;left:${i*3.25}%;width:12px;font:11px/12px monospace;white-space:pre;text-align:center;color:#31fc79;mask-image:linear-gradient(transparent,#000);text-shadow:0 0 5px #00ff5c`
 col.textContent=Array.from({length:12},()=>chars[Math.floor(Math.random()*chars.length)]).join('\n')
 const tip=make('span')
 tip.textContent='\n'+chars[i];tip.style.color='#e1ffea';col.append(tip);rain.append(col)
 const duration=1500+Math.random()*1900
 if(!reduced)col.animate([{transform:'translateY(-100%)'},{transform:'translateY(150px)'}],{duration,delay:-Math.random()*duration,iterations:Infinity})
 else col.style.transform='translateY(-65px)'
 }
 box.append(rain)
 }
 body.append(head,sub);box.append(dot,body);shadow.append(box);document.documentElement.append(host)
 row={host,head,sub,dot,box,h,matrix};stack.set(id,row)
 if(!reduced)box.animate([{transform:'translateY(14px)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:320,easing:'ease-out'})
 }
 function layout(){
 let offset=18
 for(const item of stack.values()){item.host.style.bottom=offset+'px';offset+=item.box.offsetHeight+10}
 }
 clearTimeout(row.timer);row.fade?.cancel()
 row.head.textContent=(matrix?'RECALL // ':'Recall · ')+title
 row.sub.textContent=detail
 row.dot.textContent=state==='ok'?'✓':state==='error'?'!':matrix?'>_':'R'
 row.dot.style.background=state==='error'?'#ffc3b7':matrix?'#54ff92':`hsl(${h} 92% 80%)`
 layout()
 row.timer=setTimeout(async()=>{
 if(!reduced){
 row.fade=row.box.animate([{opacity:1},{opacity:0}],{duration:250})
 try{await row.fade.finished}catch{return}
 }
 if(stack.get(id)!==row)return
 row.host.remove();stack.delete(id);layout()
 },state==='busy'?200000:state==='error'?10500:8500)
}
