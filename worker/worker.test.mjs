import {readFileSync} from 'node:fs';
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
    assert.equal(options.redirect,'manual');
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

for(const [stage,expected] of [['vars',env.APP_ORIGIN],['env.dev.vars','http://localhost:8787']])
test(stage+' accepts preflight and POST only from its own origin',async t=>{
  const config=readFileSync(new URL('./wrangler.toml',import.meta.url),'utf8');
  const origin=config.split('['+stage+']')[1].split('[')[0].match(/^APP_ORIGIN\s*=\s*"([^"]+)"/m)[1];
  assert.equal(origin,expected);
  const bindings={...env,APP_ORIGIN:origin};
  const upstream=t.mock.method(globalThis,'fetch',async(_,options)=>{
    const schema=JSON.parse(options.body).response_format.json_schema.schema;
    const changes=Object.fromEntries(schema.properties.changes.required.map(k=>[k,null]));
    const content=JSON.stringify({changes,unsupported:[],max_extra_minutes:null});
    return Response.json({choices:[{message:{content}}]});
  });
  for(const page of [
    'https://dkfljglsd.github.io/myway/',
    'https://dkfljglsd.github.io/myway/?v=c4463ed',
    'https://dkfljglsd.github.io/another-project/',
    'http://localhost:8787/',
    'http://localhost:8000/',
    'http://127.0.0.1:8787/',
    'file:///myway/index.html',
    'https://other.github.io/myway/',
    'http://dkfljglsd.github.io/myway/',
    'https://dkfljglsd.github.io:8443/myway/',
    null
  ]){
    const from=page && new URL(page).origin;
    const allowed=from===origin;
    const headers=from?{Origin:from}:{};
    const preflight=await send(null,{method:'OPTIONS',body:undefined,headers:{
      ...headers,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'
    }},bindings);
    const post=await send({text:'밝은 길'},{headers:{...headers,'Content-Type':'application/json'}},bindings);
    assert.equal(preflight.status,allowed?204:403,page);
    assert.equal(post.status,allowed?200:403,page);
    for(const response of [preflight,post])
      assert.equal(response.headers.get('Access-Control-Allow-Origin'),allowed?origin:null);
    if(allowed){
      assert.match(preflight.headers.get('Access-Control-Allow-Methods'),/POST/);
      assert.match(preflight.headers.get('Access-Control-Allow-Headers'),/content-type/i);
    }
  }
  assert.equal(upstream.mock.callCount(),stage==='vars'?3:1);
});
