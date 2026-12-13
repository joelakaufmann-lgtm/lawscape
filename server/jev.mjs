import { nameOptions } from '../js/data/lawyer-names.js';

// Reserve before the outbound request. One small daily counter per Access
// identity, including new players who have yet to create a character.
export function reserveName(kv, now) {
  const day=Math.floor(now/86400000);
  const prior=kv.get('jevNames');
  const count=prior?.day===day ? prior.count : 0;
  if(count>=12 || now-(prior?.at??-Infinity)<1500)return false;
  kv.put('jevNames',{day,count:count+1,at:now});
  return true;
}

export async function jevName(key, send=fetch) {
  if(!key)return null;
  const options=nameOptions();
  const criteria=Object.fromEntries(options.map((name,i)=>['candidate_'+i,name]));
  try{
    const response=await send('https://api.typesafe.ai/v1/systemone',{
      // Workers supports manual redirects. Treat a redirect as a failed
      // response so the Authorization header never travels to another host.
      method:'POST',redirect:'manual',signal:AbortSignal.timeout(10000),
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+key},
      body:JSON.stringify({
        model:'jev-latest',
        state:'LawScape, 2047. A fictional new associate arrives at a law firm on Mars.',
        questions:{lawyer:{type:'choice',instructions:'Which full name sounds most natural and memorable when introducing this attorney to the court?',criteria}},
      }),
    });
    if(!response.ok)return null;
    const answer=(await response.json()).answers?.lawyer;
    return answer?.type==='choice' && Object.hasOwn(criteria,answer.choice) ? criteria[answer.choice] : null;
  }catch{return null;}
}
