import assert from 'node:assert/strict'
import {endpoint,connect,disconnect,complete} from '../extension/provider.js'
import {request,source,route,html} from '../extension/core.js'
import {formatText} from '../extension/safe-markdown.js'
import {generate} from '../extension/quick.js'
import {revision} from '../extension/tutor.js'
import {merge,groups} from '../extension/collection.js'
for(const bad of ['http://example.com/chat/completions','https://example.com/chat/completions?key=test','https://test@localhost/v1/chat/completions','file:///chat/completions'])assert.throws(()=>endpoint(bad))
assert.equal(source('javascript:alert(1)'),'')
assert.equal(source('https://example.com/guide?private=data#fragment'),'https://example.com/guide')
assert.equal(source('https://www.youtube.com/watch?v=abc&t=42s&token=x'),'https://www.youtube.com/watch?v=abc&t=42s')
assert.throws(()=>route('..','Python'))
assert(!html('<b>[sound:example]</b>').includes('[sound:'))
assert(!formatText('![[other]] <img src=x>').includes('<img'))
assert.equal(formatText('```python\n    print(1 < 2)\n```'),'```python\n    print(1 < 2)\n```')
assert(!formatText('```dataviewjs\nexample\n```').includes('dataviewjs'))
const state={},origin='https://api.example.com/*',url='https://api.example.com/v1/chat/completions'
let allowed=false,calls=0
global.chrome={storage:{session:{set:s=>Object.assign(state,s),get:()=>state,remove:k=>delete state[k]},local:{get:()=>({examples:[{front:'PRIVATE EXAMPLE',back:'example',tags:[],level:0}]})}},permissions:{
 request:({origins})=>{assert.deepEqual(origins,[origin]);return allowed=true},
 contains:()=>allowed,remove:()=>allowed=false}}
global.fetch=async(target,options)=>{
 calls++
 assert.equal(target,url)
 assert.equal(options.redirect,'error')
 assert.equal(options.credentials,'omit')
 assert(!options.body.includes('PRIVATE EXAMPLE'))
 assert(!options.body.includes('fake-secret'))
 assert.equal(options.headers.Authorization,'Bearer fake-secret')
 return Response.json({choices:[{message:{content:JSON.stringify({front:'Example?',back:'Example',tags:['Python']})}}]})
}
await connect(url,'demo','fake-secret',false)
const provider=state.provider
for(const i of [0,1,2])assert.equal((await generate('Example',i,{})).deck,'Computer Science::Python')
for(const mode of ['why','simple'])await complete(provider,revision({front:'Q',back:'A',statement:'Example'},mode,'demo'),undefined)
assert.equal(calls,5)
await disconnect()
assert.equal(allowed,false)
assert(!state.provider)
await assert.rejects(complete(provider,request('x',0,'demo')))
assert.equal(calls,5)
assert.deepEqual(groups(merge([{id:'a',deck:'CS::Python'}],[{id:'a',folder:'CS::Python'}])),[['Python',1]])
console.log('Release checks passed')
