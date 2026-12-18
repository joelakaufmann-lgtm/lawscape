// Only an invited adult can decrypt the review copy. The random 256-bit
// invitation is a bearer key, not an identity or age verification service.
function bytes(text) {
  return Uint8Array.from(atob(text), c=>c.charCodeAt(0));
}
function key(code) {
  if(!/^[A-Za-z0-9_-]{43}$/.test(code))throw Error('Invalid invitation');
  return crypto.subtle.importKey('raw',bytes(code.replaceAll('-','+').replaceAll('_','/')),'AES-GCM',false,['encrypt','decrypt']);
}
export async function sealVisit(script,code) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const data=new TextEncoder().encode(JSON.stringify(script));
  const sealed=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(code),data);
  return [iv,new Uint8Array(sealed)].map(array=>btoa(String.fromCharCode(...array)));
}
export async function unlockVisit(packet,code,adult) {
  if(adult!==true)return null;
  try {
    const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(packet[0])},await key(code),bytes(packet[1]));
    return JSON.parse(new TextDecoder().decode(data));
  } catch {return null;}
}

// No answer field, transcript, scores, witness identity or timestamps.
export function newVisit(){
  return {stage:'choose',at:0,paused:false,again:false,watch:false,story:0};
}
export function visitStep(s,op,question){
  if(s.stage==='stopped')return s;
  if(op==='stop')return {stage:'stopped'};
  if(s.paused)return op==='resume'?{...s,paused:false}:s;
  if(op==='pause')return {...s,paused:true};
  if(op==='tour')return {...newVisit(),stage:'tour'};
  if(op==='practice')return {...newVisit(),stage:'prepare'};
  if(s.stage==='tour'&&op==='tools')return {...s,stage:'tools'};
  if(s.stage==='prepare'&&['owner','bystander'].includes(op))return {...s,stage:'facts',story:Number(op==='bystander')};
  if(s.stage==='facts'&&['stand','watch'].includes(op))return {...s,stage:'stand',watch:op==='watch'};
  if(s.stage!=='stand'||!question)return s;
  if(s.reply){
    if(op!=='next')return s;
    return {...s,stage:question.id==='fix'?'done':'stand',reply:null,at:s.at+1,again:false};
  }
  if(question.ruling)return op==='wait'?{...s,reply:question.ruling}:s;
  if(op==='clarify'&&!s.again)return {...s,again:true};
  if(op==='watch')return {...s,watch:true};
  if(op==='observe'&&s.watch)return {...s,reply:'The witness takes a moment. Juniper waits without offering an answer.'};
  if(s.watch)return s;
  if(question.id==='promise')return op==='promise'?{...s,reply:'Thank you. You may ask for help or a break at any time.'}:s;
  if(op==='correct'&&question.id==='fix')return {...s,correcting:true};
  if(op==='unknown')return {...s,reply:'Thank you. You don’t have to guess.'};
  if(op==='pass')return {...s,reply:'We can leave that question here.'};
  if(op==='spoken')return {...s,reply:question.id==='fix'?'Thank you. You can step down now.':'Thank you. Take your time.'};
  return s;
}
