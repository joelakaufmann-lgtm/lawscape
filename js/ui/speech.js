// Readable, paged dialogue anchored to the animated actor in world space.
import { splitSpeech } from '../deposition-scene.js';
import { playJusticeGreeting, stopJusticeGreeting } from '../audio/music.js';

const speakers=new Map();
let identify;
export function connectSpeakers(fn){identify=fn;}
export function dismissSpeech(id){
  const prior=speakers.get(id);
  if(!prior)return;
  if(prior.greeting)stopJusticeGreeting();
  clearTimeout(prior.timer);
  prior.node.remove();
  speakers.delete(id);
}
export function clearSpeech(){
  for(const id of speakers.keys())dismissSpeech(id);
}
export function showSpeech(id,actor,name,text,ms=0){
  dismissSpeech(id);
  if(!actor||!text)return;
  const node=document.createElement('aside'), label=document.createElement('strong'), line=document.createElement('div');
  node.className='actor-speech';
  node.dataset.speech=id;
  node.setAttribute('aria-live','polite');
  label.textContent=name;
  node.append(label,line);
  const pages=splitSpeech(text,window.innerWidth<630?108:180);
  line.textContent=pages[0];
  if(pages.length>1){
    let at=0;
    const nav=document.createElement('footer');
    const prev=document.createElement('button'),next=document.createElement('button'),count=document.createElement('span');
    prev.textContent='Back';next.textContent='Next';
    const page=i=>{
      at=i;
      line.textContent=pages[i];count.textContent=(i+1)+' / '+pages.length;
      prev.disabled=i===0;next.disabled=i===pages.length-1;
      node.scrollTop=0;
    };
    prev.onclick=()=>page(at-1);next.onclick=()=>page(at+1);
    nav.append(prev,count,next);node.append(nav);
    page(0);
  }
  document.getElementById('game').append(node);
  speakers.set(id,{actor,node,label,text,timer:ms?setTimeout(()=>dismissSpeech(id),ms):null});
}

// Only a local introduction opts in. Replacement bubbles (including replies
// in the same conversation) discard the button and stop the previous clip.
export function voiceGreeting(id, justiceId) {
  const bubble = speakers.get(id);
  if (!bubble || bubble.greeting) return;
  const play = () => playJusticeGreeting(justiceId, bubble.text);
  if (!play()) return;
  bubble.greeting = true;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'play-greeting';
  button.textContent = '▶ Robot voice';
  button.title = 'Replay synthetic greeting';
  button.setAttribute('aria-label', button.title);
  button.onclick = play;
  bubble.label.append(button);
}
export function speakDialogue(name,text){
  const actor=identify?.(name);
  if(!actor||!text)return false;
  dismissSpeech('arrival');
  showSpeech('dialogue',actor,name,text);
  return true;
}
export function speakerFrame(panel){
  const item=speakers.get('dialogue')||speakers.get('justice')||speakers.get('arrival');
  if(!item)return null;
  return {actor:item.actor, height:item.node.offsetHeight, panel:panel?.getBoundingClientRect()};
}
export function positionSpeech(view){
  const boxes=[];
  for(const {node,actor} of speakers.values()){
    const {x,y}=view.worldToScreen(actor.x,actor.y);
    const w=node.offsetWidth,h=node.offsetHeight;
    const left=Math.min(innerWidth-w-6,Math.max(6,x-w/2));
    let top=y-view.viewScale*(actor.activity==='sitting'?80:103)-h-7;
    for(const box of boxes)if(left+w>box.left&&left<box.left+box.w&&top<box.top+box.h+10&&top+h+10>box.top)top=box.top-h-12;
    top=Math.max(4,top);
    node.style.left=Math.round(left)+'px';node.style.top=Math.round(top)+'px';
    node.style.setProperty('--tail',Math.min(w-14,Math.max(14,x-left))+'px');
    boxes.push({left,top,w,h});
  }
}
