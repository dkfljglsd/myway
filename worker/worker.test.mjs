import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from './index.mjs';

const env={APP_ORIGIN:'https://dkfljglsd.github.io',OPENAI_API_KEY:'fake',LIMIT:{limit:async()=>({success:true})}};
const send=(body,options={},bindings=env)=>worker.fetch(new Request('https://example.org/conditions',{
  method:'POST',headers:{Origin:env.APP_ORIGIN,'Content-Type':'application/json'},body:JSON.stringify(body),...options
}),bindings);

test('reject malformed or disallowed requests before using the key',async()=>{
  const q={text:'밝은 길'};
  assert.equal((await send(q,{headers:{Origin:'null'}})).status,403);
  assert.equal((await send(q,{method:'OPTIONS',body:undefined})).status,204);
  assert.equal((await send({text:'a'.repeat(9000)})).status,413);
  assert.equal((await send({text:'a'.repeat(501)})).status,400);
  assert.equal((await send({...q,current:{conds:{invalid:3}}})).status,400);
  assert.equal((await send(q,{},{...env,OPENAI_API_KEY:''})).status,503);
  assert.equal((await send(q,{},{...env,LIMIT:{limit:async()=>({success:false})}})).status,429);
});

test('route, preference and feedback modes use a fixed upstream and schema',async t=>{
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(url,'https://api.openai.com/v1/chat/completions');
    assert.equal(options.headers.Authorization,'Bearer fake');
    const payload=JSON.parse(options.body);
    assert.equal(payload.model,'gpt-6.1-terra');
    const schema=payload.response_format.json_schema.schema;
    const changes=Object.fromEntries(schema.properties.changes.required.map(k=>[k,k==='bright'?2:null]));
    const content=JSON.stringify({changes,unsupported:['그늘'],max_extra_minutes:null,origin:null,destination:'유성온천역'});
    return Response.json({choices:[{message:{content}}]});
  });
  for(const mode of [{places:true},{feedback:true},{}]){
    const response=await send({text:'유성온천역까지 밝은 길로, 그늘도',...mode,model:'other',messages:[]});
    assert.equal(response.status,200);
    const data=await response.json();
    assert.equal(data.changes.bright,2);
    assert.deepEqual(data.unsupported,['그늘']);
    assert.equal(data.destination,mode.places?'유성온천역':undefined);
  }
});

test('upstream errors stay private',async t=>{
  t.mock.method(globalThis,'fetch',async()=>new Response('private details',{status:401}));
  const res=await send({text:'밝은 길'});
  assert.equal(res.status,502);assert.equal(await res.text(),'');
});
