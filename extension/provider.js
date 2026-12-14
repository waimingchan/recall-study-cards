// Credentials never enter local/sync storage, URLs, notices or page scripts.
export function endpoint(raw){
 let url
 try{url=new URL(raw.trim())}catch{throw Error('Enter the full HTTPS chat completions URL.')}
 if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||
 !url.pathname.endsWith('/chat/completions')||url.hostname.endsWith('.')||url.port)
 throw Error('Use an HTTPS URL ending in /chat/completions on port 443 without credentials or query parameters.')
 return {url:url.href,origin:'https://'+url.hostname+'/*'}
}
export async function remote(){
 const {provider}=await chrome.storage.session.get('provider')
 return provider
}
export async function connect(raw,model,key,examples){
 const target=endpoint(raw)
 if(!model||!key||/[\s\x00-\x1f]/.test(key))throw Error('Enter a model ID and an API key.')
 if(!await chrome.permissions.request({origins:[target.origin]}))throw Error('Provider access declined.')
 const prior=await remote()
 await chrome.storage.session.set({provider:{...target,model,key,examples}})
 if(prior&&prior.origin!==target.origin)await chrome.permissions.remove({origins:[prior.origin]})
}
export async function disconnect(){
 const prior=await remote()
 await chrome.storage.session.remove('provider')
 if(prior)await chrome.permissions.remove({origins:[prior.origin]})
}
export async function complete(provider,body,signal){
 const target=endpoint(provider.url)
 if(target.origin!==provider.origin||!await chrome.permissions.contains({origins:[target.origin]}))
 throw Error('Reconnect the HTTPS provider in Connections.')
 const active=await remote()
 if(active?.url!==target.url||active.key!==provider.key||active.model!==provider.model||active.examples!==provider.examples)
 throw Error('Connection changed. Try again.')
 const fields=Object.keys(body.response_format.json_schema.schema.properties)
 const messages=body.messages.map(m=>({...m}))
 messages[0].content+=' Respond with only a JSON object with these fields: '+fields.join(', ')+'. Use strings except tags, which must be an array of strings when requested.'
 let r
 try{
 r=await fetch(target.url,{method:'POST',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',
 headers:{'Content-Type':'application/json',Authorization:'Bearer '+provider.key},
 body:JSON.stringify({model:provider.model,messages,max_tokens:body.max_tokens,temperature:body.temperature,stream:false}),
 signal:signal||AbortSignal.timeout(25000)})
 }catch(e){throw Error(e.name==='AbortError'?'Cancelled.':'Provider connection failed or timed out. Check the endpoint.')}
 if(!r.ok)throw Error('API returned HTTP '+r.status+'. Check credentials, model and usage limits.')
 try{
 const data=await r.json()
 const text=data.choices[0].message.content.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'')
 const result=JSON.parse(text)
 for(const key of fields){
 if(key==='tags'){
 if(!Array.isArray(result.tags)||!result.tags.length||result.tags.length>8||result.tags.some(t=>typeof t!=='string'||t.length>80))throw Error()
 }else if(typeof result[key]!=='string'||!result[key].trim()||result[key].length>8000)throw Error()
 }
 return {choices:[{message:{content:JSON.stringify(result)}}]}
 }catch{throw Error('The provider returned an incomplete card. Check model compatibility.')}
}
