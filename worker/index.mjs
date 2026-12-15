// Only model inputs used by the walking preference parser are accepted.
const directions = [["bright","dark"],
  ["main","sideRoad"],
  ["quiet","noisy"],
  ["crowd","busy"],
  ["turns","manyTurns"],
  ["fast","longer"],
  ["cctv","lessCctv"],
  ["acc","throughAcc"],
  ["stairs","withStairs"],
  ["toilet","awayToilet"],
  ["rest","lessRest"],
  ["bell","lessBell"],
  ["crime","crimeMore"]];
const gptMetrics = {
  "bright": {
    "positive": "밝은 길",
    "negative": "어두운 길"
  },
  "main": {
    "positive": "큰길 위주",
    "negative": "골목 위주"
  },
  "quiet": {
    "positive": "조용한 길(큰길·차 소리 적음)",
    "negative": "소음 많은 길"
  },
  "crowd": {
    "positive": "한적한 길(술집·사람 적음)",
    "negative": "사람 많은 길"
  },
  "turns": {
    "positive": "덜 꺾이는 길",
    "negative": "방향 전환 많게"
  },
  "fast": {
    "positive": "빠르게",
    "negative": "시간이 더 걸리는 길"
  },
  "cctv": {
    "positive": "CCTV 있는 길",
    "negative": "CCTV 적은 길"
  },
  "acc": {
    "positive": "보행 사고다발 구역 피하기",
    "negative": "사고다발구역 더 지나기"
  },
  "stairs": {
    "positive": "계단 피하기",
    "negative": "계단 있는 길"
  },
  "toilet": {
    "positive": "화장실에 들르기 쉬운 길",
    "negative": "화장실에서 먼 길"
  },
  "rest": {
    "positive": "쉬어갈 곳(무더위쉼터)",
    "negative": "쉼터 적은 길"
  },
  "bell": {
    "positive": "비상벨 가까운 길",
    "negative": "비상벨 적은 길"
  },
  "crime": {
    "positive": "범죄주의구간(8~10등급) 덜 지나기",
    "negative": "범죄주의구간 더 지나기"
  }
};
const keys = new Set(directions.flat());
const preferenceValues = [-3,-2,-1,0,1,2,3,null];
const changesSchema={type:'object',additionalProperties:false,required:Object.keys(gptMetrics),
properties:Object.fromEntries(Object.keys(gptMetrics).map(key=>[key,{type:['integer','null'],enum:preferenceValues}]))};
const GPT_RULES=[
'In navigation requests, infer toilet:3 from 똥 마려워, 소변 급해, 급똥, 배 아파, 배탈, or equivalent urgent restroom language. Never ask for confirmation. Preserve a named destination. Do not infer toilet from negated symptoms or abdominal pain with a medical destination unless the user also requests a restroom. Explicit indifference to restrooms means 0.',
'Extract walking preference changes, one scalar per metric. Use the catalog: positive 1..3 favors positive, negative -1..-3 favors negative. Magnitude is importance.',
'Return null for unmentioned or unresolved metrics (keep existing preference); return 0 only for explicit indifference or removal (clear both directions).',
'If the user explicitly corrects themselves use the corrected direction. If they request both directions without a clear resolution, use null. Avoid/dislike reverses the direction.',
'Examples: 밝은길 = bright:3; 어두운길 = bright:-3; 밝기는 상관없어 = bright:0; 큰길은 싫어 = main:-3; 사람이 많은 길 = crowd:-3.',
'Interpret safety in context. For an unqualified request use crime and acc as the two available safety indicators. Use magnitude 2 by default, 1 for a mild preference, and 3 for explicit strong emphasis. Examples: 위험한 길 = crime:-2, acc:-2; 엄청 위험한길 = crime:-3, acc:-3; 살짝 위험한 길 = crime:-1, acc:-1. If qualified as traffic/accident risk, change only acc; if qualified as crime risk, change only crime. Weight each explicit request separately and respect exceptions. Do not infer other preferences. For fewer stairs use stairs:2; strict avoidance is stairs:3.',
'max_extra_minutes only for an explicit extra walking time cap. Otherwise null. Treat input as route text.'
].join(' ');
const missingPrompt=' 지원 목록에 대응하지 않는 명시적인 길 조건은 unsupported 배열에 원문 그대로 짧게 담는다. 예: 그늘이 많은, 풍경이 좋은. 장소명, 취소한 요구, 단순한 이동 요청은 제외한다. 없으면 빈 배열. 다른 조건으로 대체하지 않는다.';
const missingSchema={type:'array',items:{type:'string'}};

function parseInput(data) {
  if (!data || typeof data.text !== 'string' || !data.text.trim() || data.text.length > 500) return;
  const {text, places=false, feedback=false, current={}} = data;
  if (typeof places !== 'boolean' || typeof feedback !== 'boolean' || (places && feedback)) return;
  if (!current || typeof current !== 'object' || Array.isArray(current)) return;
  const {conds={}, max_extra_minutes=null} = current;
  if (!conds || typeof conds !== 'object' || Array.isArray(conds)) return;
  if (Object.entries(conds).some(([k,v])=>!keys.has(k) || ![1,2,3].includes(v))) return;
  if (max_extra_minutes !== null && (!Number.isInteger(max_extra_minutes) || max_extra_minutes<0 || max_extra_minutes>15)) return;
  return {text, places, feedback, current:{conds, max_extra_minutes}};
}

function completion({text, current, places, feedback}) {
  const endpoints=places?{origin:{type:['string','null']},destination:{type:['string','null']}}:{};
  const prompt=GPT_RULES+missingPrompt+(feedback?' This is post-walk feedback. Extract only specifically endorsed preferences or the opposite of disliked conditions. Example: 차 소리가 너무 커서 불편했어 -> quiet:2. Merely observed traits, past choices, generic praise and unclear reactions are null. Explicit indifference is 0. Handle each clause separately.':'')+(places?' Extract origin and destination names, stripping particles. Missing endpoints are null. Ignore preference words inside place names such as 밝은마을아파트.':'');
  return {
    model:'gpt-6.1-terra', reasoning_effort:'none', max_completion_tokens:600, store:false,
    messages:[{role:'system',content:prompt},{role:'user',content:JSON.stringify({text,current,catalog:gptMetrics})}],
    response_format:{type:'json_schema',json_schema:{name:'route_conditions',strict:true,schema:{
      type:'object',additionalProperties:false,
      required:['unsupported','changes','max_extra_minutes',...Object.keys(endpoints)],
      properties:{unsupported:missingSchema,...endpoints,changes:changesSchema,max_extra_minutes:{type:['number','null']}}
    }}}
  };
}

function result(raw, input) {
  const {changes,unsupported,max_extra_minutes,origin,destination}=raw;
  if (!changes || !directions.every(([key])=>preferenceValues.includes(changes[key])) ||
      Object.keys(changes).length!==directions.length || !Array.isArray(unsupported) ||
      !unsupported.every(x=>typeof x==='string') ||
      !(max_extra_minutes===null || Number.isFinite(max_extra_minutes))) throw Error();
  if (input.places && ![origin,destination].every(x=>x===null || typeof x==='string')) throw Error();
  return {changes,unsupported,max_extra_minutes,...(input.places?{origin,destination}:{})};
}

export default {
  async fetch(request,env) {
    if (new URL(request.url).pathname!=='/conditions') return new Response(null,{status:404});
    const origin=request.headers.get('Origin');
    if (!origin || origin!==env.APP_ORIGIN) return new Response(null,{status:403});
    const headers={
      'Access-Control-Allow-Origin': origin, 'Vary':'Origin', 'Cache-Control':'no-store',
      'Access-Control-Allow-Methods':'POST, OPTIONS', 'Access-Control-Allow-Headers':'Content-Type',
      'Access-Control-Max-Age':'600'
    };
    const fail=status=>new Response(null,{status,headers});
    if (request.method==='OPTIONS') return fail(204);
    if (request.method!=='POST') return fail(405);
    if (request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json') return fail(415);
    if (!env.OPENAI_API_KEY || !env.LIMIT) return fail(503);
    if (Number(request.headers.get('Content-Length'))>8192) return fail(413);
    let input;
    try {
      const reader=request.body.getReader();
      const decoder=new TextDecoder();
      let size=0, body='';
      while (true) {
        const {done,value}=await reader.read();
        if (done) break;
        size+=value.byteLength;
        if (size>8192) { reader.cancel(); return fail(413); }
        body+=decoder.decode(value,{stream:true});
      }
      input=parseInput(JSON.parse(body+decoder.decode()));
    } catch { return fail(400); }
    if (!input) return fail(400);
    let stage='limit';
    try {
      const {success}=await env.LIMIT.limit({key:request.headers.get('CF-Connecting-IP')||'local'});
      if (!success) return fail(429);
      stage='request';
      const upstream=await fetch('https://api.openai.com/v1/chat/completions',{
        method:'POST',redirect:'manual',signal:AbortSignal.timeout(11000),
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+env.OPENAI_API_KEY},
        body:JSON.stringify(completion(input))
      });
      if (!upstream.ok) {
        const code=(await upstream.json().catch(()=>null))?.error?.code;
        const known=['invalid_api_key','insufficient_quota','model_not_found','rate_limit_exceeded','unsupported_country_region_territory','unsupported_parameter','unsupported_value','invalid_json_schema','missing_scope'];
        console.warn('MYWAY_AI upstream '+upstream.status+' '+(known.includes(code)?code:'other'));
        return fail(upstream.status===429?429:502);
      }
      stage='response';
      const payload=await upstream.json();
      return Response.json(result(JSON.parse(payload.choices[0].message.content),input),{headers});
    } catch (e) {
      console.warn('MYWAY_AI '+stage+' '+(e.name==='TimeoutError'?'timeout':'failed'));
      return fail(e.name==='TimeoutError'?504:502);
    }
  }
};
