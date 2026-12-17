// Adapted from Ask Supreme Court 0.3.1, assets/rehearsal.js. The packet
// loader is deliberately separate from the game bundle and the answer history.
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const link=(url,label)=>/^https:\/\/www\.(supremecourt|govinfo)\.gov\//.test(url)?`<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)} ↗</a>`:'';
const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const on=(id,handler,event='click')=>$(id)?.addEventListener(event,handler);
const button=(id,text,cls='')=>`<button class="${cls}" id="${id}">${esc(text)}</button>`;
const selector=(id,label,items,value)=>`<label>${esc(label)}<select id="${id}">${items.map(([v,label])=>`<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(label)}</option>`).join('')}</select></label>`;
const columns=(body,side)=>`<div class="columns"><section class="stack">${body}</section><aside class="stack">${side}</aside></div>`;
const panel=(body,cls='')=>`<div class="panel stack ${cls}">${body}</div>`;
const head=t=>`<div class="kicker">${esc(t)}</div>`;
const quantity=(n,word)=>n+' '+word+(n===1?'':'s');
const params=new URLSearchParams(location.search);
const key=params.get('case')||'25-246';
const item=CASES.find(c=>c.dockets.includes(key));
const mode=params.get('mode') || (item?.scheduled?'briefs':'practice');
let packet,record,session,recordedTurn,storedSeed='',currentVoice=null,readToken=0;
let muted=params.get('muted')==='1';
let automatic=!muted&&params.get('auto')!=='0';
let readerTimer,waitingForVoices;
const embedded=window.parent!==window;
const target=location.protocol==='file:'?'*':location.origin;
const tellGame=message=>{if(embedded)parent.postMessage(message,target)};
const portrait=jid=>jid?`<img class="robot" data-robot="${esc(jid)}" alt="" hidden>`:'';
let artwork={};
function paintRobots() {
  for(const img of document.querySelectorAll('[data-robot]')){
    const src=artwork[img.dataset.robot];
    if(typeof src==='string'&&src.startsWith('data:image/png;base64,')){
      img.src=src;
      img.hidden=false;
    }
  }
}
function requestExit(){
  confirmLeave(()=>{cleanup();tellGame('rehearsal:exit')});
}
window.addEventListener('message',event=>{
  if(!embedded||event.source!==parent||(target!=='*'&&event.origin!==target))return;
  if(event.data==='rehearsal:leave')requestExit();
  if(event.data?.type==='rehearsal:portraits'&&event.data.art){
    artwork=event.data.art;
    paintRobots();
  }
});
document.addEventListener('keydown',event=>{
  if(embedded&&event.key==='Escape'&&!$('modal').open&&!event.defaultPrevented){
    event.preventDefault();
    requestExit();
  }
});
function stopPlayback(){
  for(const audio of document.querySelectorAll('audio'))audio.pause();
}
function setupAudio(el){
  el.muted=muted;
  el.onvolumechange=()=>{
    if(!el.isConnected)return;
    muted=el.muted;
    if(muted){automatic=false;if($('autoRead'))$('autoRead').checked=false}
  };
  el.addEventListener('play',()=>{
    for(const other of document.querySelectorAll('audio'))if(other!==el)other.pause();
    stopMic();
    stopReader();
  });
}
let activeMic=null,interval=null,spoken=0,captureTime=0,captureStart=0;
const media=()=>document.querySelector('audio');
const notice=s=>{$('status').textContent=s};
function modal(title,body){
  $('heading').textContent=title;$('details').innerHTML=body;
  if(!$('modal').open)$('modal').showModal();
  $('modal').scrollTop=0;
}
function cleanup(){
  clearInterval(interval);stopReader();stopMic();stopPlayback();notice('');
}
function show(html){
  cleanup();$('stage').innerHTML=html;paintRobots();scrollTo(0,0);
}
function confirmLeave(leave,changingQuestion=false){
  if(!session?.history.length&&!$('answer')?.value.trim()&&!$('continue')&&!$('resume')&&!interrupted&&!activeMic){
    leave();return;
  }
  stopReader();stopMic();stopPlayback();
  const warning=changingQuestion?'Changing questions will clear your response.':
    'Leaving clears your draft and answers. You can save completed exchanges from the review screen.';
  modal(changingQuestion?'Change question?':'Leave this exercise?',
    `<p>${warning}</p><div class="actions">${button('stay','Stay here','primary')}${button('leave',changingQuestion?'Change question':'Leave exercise')}</div>`);
  on('leave',()=>{$('modal').close();leave()});
  on('stay',()=>$('modal').close());
}
function go(docket,choice,turn){
  const dest=new URL(location.href);
  dest.search=new URLSearchParams({case:docket,mode:choice,...turn?{turn}:{},...muted?{muted:'1'}:{},...automatic?{}:{auto:'0'}});
  dest.hash='';
  confirmLeave(()=>{
    cleanup();
    tellGame('rehearsal:loading');
    location.replace(dest);
  });
}
function allCases(){
  modal('Select an argument','<label>Search docket, name or issue<input id="findCase" type="search" autocomplete="off" placeholder="Try Jouppi or 25-246"></label><div id="caseList"></div>');
  function filter(){
    const needle=$('findCase').value.toLowerCase().trim();
    const matches=CASES.filter(c=>[c.title,c.topic,...c.dockets].join(' ').toLowerCase().includes(needle));
    $('caseList').innerHTML=matches.map(c=>`<button data-case="${c.docket}">${esc(c.title)}<small>${esc(c.dockets.join(' + '))} · ${c.date} · ${c.scheduled?'Briefs only':'All three modes'}</small></button>`).join('')||'<p>No matching case in this term.</p>';
    for(const b of $('caseList').children)if(b.dataset.case)b.onclick=()=>{
      const c=matches.find(c=>c.docket===b.dataset.case);
      go(c.docket,c.scheduled?'briefs':mode);
    };
  }
  on('findCase',filter,'input');filter();$('findCase').focus();
}
function documents(){
  const filings=[...packet.filings].sort((a,b)=>Number(b.kind==='brief')-Number(a.kind==='brief'));
  modal('Case file',`<p class="quote">${esc(packet.question)}</p>
  <p class="mini">${esc(packet.lowerCourt)} · ${esc(packet.decisionBelow)} · ${link(packet.questionUrl,'Question presented')} ${link(packet.dayCallUrl||packet.calendarUrl,'Argument schedule')}</p>
  ${packet.companion?link(packet.companion.questionUrl,'Companion · '+packet.companion.docket):''}
  ${packet.authorities?`<h3>Selected authorities</h3>${packet.authorities.map(a=>`<p class="mini">${link(a.url,a.title)}</p>`).join('')}`:''}
  <p>Filings through ${esc(packet.evidenceThrough)}. Positions in briefs are advocacy. Check the record before treating a statement as a finding.</p>
  <label>Find a brief<input type="search" id="findBrief"></label><div id="filings"></div>`);
  const filter=()=>{
    const list=filings.filter(f=>f.title.toLowerCase().includes($('findBrief').value.toLowerCase()));
    $('filings').innerHTML=list.map(f=>`<div class="brief">${link(f.url,f.title)}<small>${esc(f.date)} · ${esc(f.kind)}</small></div>`).join('')||'No matching filings in this packet.';
  };filter();on('findBrief',filter,'input');
}
function seatStudy(jid) {
  const seat=packet.panel.find(x=>x.jid===jid);if(!seat)return;
  modal(seat.name,`${head('Practice direction')}<p class="quote">${esc(seat.style)}</p>
  <p>Through ${esc(packet.cutoff)} · ${packet.arguments} eligible fall 2026 arguments. ${seat.measured?`${seat.measured} of ${seat.total} questions measured in ${seat.cases} cases. Median pace ${Math.round(seat.wpm)} words/min, with ${Number(seat.quiet).toFixed(1)}% internal quiet time.`:'Using neutral timing because the sample lacks eligible measurements.'}</p>
  ${seat.words?`<p>Median question length was ${seat.words} words. The median was ${seat.back??'—'} words on returns after counsel and ${seat.other??'—'} on other turns.</p>`:''}
  <p class="mini">Earlier exchanges provide examples of form. These samples cannot establish views, participation or votes.</p>
  ${(seat.examples||[]).map(e=>`<p class="rule">${link(e.pin,e.date+' · '+e.docket+' · '+e.page+':'+e.line)}<br>${esc(e.reading)}</p>`).join('')}`);
}
function bench(selected='',only=''){
  return `<div class="seats">${packet.panel.filter(s=>!only||s.jid===only).map(s=>`<button class="${selected===s.jid?'live':''}" data-seat="${esc(s.jid)}">${portrait(s.jid)}${esc(s.surname)}</button>`).join('')}</div>`;
}
function initBench(){paintRobots();for(const b of document.querySelectorAll('[data-seat]')) b.onclick=()=>seatStudy(b.dataset.seat)}
function sources(){
  modal('Sources & limits',`<p>LawScape uses the December 2026 snapshot from Ask Supreme Court 0.3.1. Replay pairs Court audio with transcript labels. Full audio streams from the Court only when you request it. Caption times are approximate. Short turns, room events and overlap can be difficult to align. Printed pinpoints open the underlying PDF.</p>
  <p>Checked Court clips and synthetic readings play one question at a time. Turn off automatic playback to read in silence. Only the current question plays before you reveal the record. Follow-ups are original exercises. The practice reader uses stock voices and timing from the selected packet.</p>
  <p>Follow-ups use local language patterns. Negations, qualifications and citations can be misunderstood. Review the exact answer, correct it and retry. There is no vote prediction or grade for matching a recorded answer.</p>
  <p>Answers stay in this tab unless you export them. Optional browser dictation may send speech to your browser provider. Use public case facts only. The practice reader requires a local English voice. It skips your typed answers.</p>
  <p>Evidence cutoff ${esc(packet.cutoff)}. Omitted matters include ${esc(packet.excluded.join(', '))}. The current practice roster is a working assumption for scheduled cases. Check changes, law and participation independently.</p>
  <p>${link(packet.questionUrl,'Question presented')} · ${link(packet.dayCallUrl||packet.calendarUrl,'Schedule')} · ${link('https://www.supremecourt.gov/casehand/Guide%20for%20Counsel%202024.pdf#page=9','Court procedure')}</p>`);
}
function stopReader(){
  readToken++;
  clearTimeout(readerTimer);
  if(waitingForVoices)window.speechSynthesis?.removeEventListener?.('voiceschanged',waitingForVoices);
  waitingForVoices=null;
  if(currentVoice)window.speechSynthesis.cancel();
  currentVoice=null;
  if($('speak'))$('speak').textContent='Read aloud';
}
function speak(step,seat,speed){
  stopReader();stopMic();stopPlayback();
  if(document.hidden)return;
  if(muted){
    modal('Enable the practice reader?',`<p>Sound is muted. Enable audio for this practice session only?</p>${button('enableReader','Enable audio','primary')}`);
    on('enableReader',()=>{$('modal').close();muted=false;speak(step,seat,speed)});
    return;
  }
  const speech=window.speechSynthesis;
  const token=readToken;
  const localVoices=()=>speech?.getVoices().filter(v=>v.localService&&/^en(?:[-_]|$)/i.test(v.lang))||[];
  const unavailable=()=>{
    if(token!==readToken)return;
    stopReader();
    notice('No local English voice is available. Use the written question or enable an English voice on this device.');
  };
  if(!speech||!window.SpeechSynthesisUtterance)return unavailable();
  const profile=LawScapeSpeech.benchVoice(step.jid,seat,speed);
  // Keep a citation typed by counsel in the caption only.
  const text=step.follow?step.question.replace(/^Which words in .+ (supply your rule|control)\?$/s,
    'Which words in that provision $1?'):step.question;
  const parts=LawScapeSpeech.speechPlan(text,profile);
  let voice,started=0;
  function read(i){
    if(token!==readToken||document.hidden)return;
    if(i===parts.length){
      if(started)spoken=(performance.now()-started)/1000;
      currentVoice=null;$('speak').textContent='Read again';return;
    }
    const part=parts[i],u=new SpeechSynthesisUtterance(part.text);
    currentVoice=u;u.rate=part.rate;u.pitch=profile.pitch;u.lang=voice.lang;u.voice=voice;
    u.onstart=()=>{if(!started)started=performance.now()};
    u.onend=()=>{
      if(token!==readToken||u!==currentVoice)return;
      clearTimeout(readerTimer);
      u.onend=u.onerror=null;
      if(part.pause)readerTimer=setTimeout(()=>read(i+1),part.pause);
      else read(i+1);
    };
    u.onerror=()=>{
      if(token!==readToken||u!==currentVoice)return;
      stopReader();notice('Could not play this line. Choose Read aloud to try again.');
    };
    readerTimer=setTimeout(u.onerror,Math.max(9000,part.text.length*140/part.rate));
    try{speech.speak(u)}catch{u.onerror?.()}
  }
  function start(){
    if(token!==readToken)return;
    voice=LawScapeSpeech.chooseVoice(localVoices(),profile);
    if(!voice)return;
    speech.removeEventListener?.('voiceschanged',start);
    waitingForVoices=null;clearTimeout(readerTimer);notice('');read(0);
  }
  $('speak').textContent='Stop reader';
  // Chrome may report an empty voice list as the frame first opens.
  waitingForVoices=start;
  speech.addEventListener?.('voiceschanged',start);
  readerTimer=setTimeout(unavailable,1600);
  start();
}
function autoControl(){
  return `<label><input type="checkbox" id="autoRead" ${automatic?'checked':''}> Play each new question</label>`;
}
function connectReader(play,enabled=true){
  on('speak',()=>currentVoice||waitingForVoices?stopReader():play());
  on('autoRead',()=>{
    automatic=$('autoRead').checked;
    if(!automatic){stopReader();stopPlayback();return}
    muted=false;
    if(media())media().muted=false;
    if(enabled)play();
  },'change');
  if(enabled&&automatic&&!muted&&!document.hidden)play();
}
function stopMic(){
  if(activeMic){const mic=activeMic;activeMic=null;mic.abort()}
  if(captureStart){captureTime+=(performance.now()-captureStart)/1000;captureStart=0}
  if($('mic'))$('mic').textContent='Dictate';
}
function dictate(){
  if(activeMic){activeMic.stop();return}
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!Recognition){notice('This browser lacks speech recognition. Use device dictation in the answer field or type.');$('answer').focus();return}
  modal('Dictate this answer?',`<p>Your browser may process speech remotely. Use public case facts only. Review and edit the draft before submitting it.</p>${button('enableMic','Start dictation','primary')}`);
  on('enableMic',()=>{
    $('modal').close();stopReader();media()?.pause();
    const mic=activeMic=new Recognition();mic.continuous=true;mic.lang='en-US';mic.interimResults=false;
    mic.onstart=()=>{if(activeMic===mic){$('mic').textContent='Stop dictation';captureStart=performance.now()}};
    mic.onresult=e=>{
      if(activeMic!==mic)return;
      for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal){
        const field=$('answer');field.value=(field.value.trim()+' '+e.results[i][0].transcript.trim()).trim();
        field.dispatchEvent(new Event('input'));
      }
    };
    mic.onerror=e=>{if(activeMic===mic)notice('Dictation unavailable ('+e.error+'). Edit the text or use device dictation.')};
    mic.onend=()=>{if(activeMic===mic)stopMic()};
    try{mic.start()}catch{stopMic();notice('Check microphone access or type your answer.')}
  });
}
function composer(label='Submit answer'){
  return panel(`<div class="row"><label for="answer" class="kicker">Your response</label><div class="actions"><span id="wordCount" class="meta"></span>${button('mic','Dictate')}</div></div>
  <textarea id="answer" rows="4" placeholder="Answer as counsel…" autocomplete="off" spellcheck="false"></textarea>
  <div class="row"><div class="actions">${button('send',label,'primary')}<span id="extra"></span></div><span id="hint" class="meta">⌘ / Ctrl + Enter</span></div>`);
}
function connectWriter(handler,draft=''){
  captureTime=0;spoken=0;
  const field=$('answer');
  field.value=draft;
  const change=()=>{$('send').disabled=!field.value.trim();$('wordCount').textContent=quantity(Hearing.count(field.value),'word')};
  change();on('answer',change,'input');on('mic',dictate);
  on('answer',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))$('send').click()},'keydown');
  on('send',()=>{if(activeMic){activeMic.stop();notice('Check the transcript, then submit again.');return}handler(field.value.trim())});
}
// Only the isolated, verified question clips ship with the game. The full
// Court recording stays unloaded until a player explicitly requests it.
function playSource(el,start=0){
  stopReader();stopMic();
  if(!el.paused){el.pause();return}
  const unavailable=()=>{
    if(el.isConnected)notice('Court audio unavailable. Read the transcript here or open the Court recording link.');
  };
  if(!/^https:\/\/www\.supremecourt\.gov\/media\/audio\//.test(record.mp3))return unavailable();
  if(!el.getAttribute('src'))el.src=record.mp3+'#t='+start;
  el.onerror=unavailable;
  el.currentTime=start;
  el.play().then(()=>notice('')).catch(err=>{if(err.name!=='AbortError')unavailable()});
}
function pin(t){return link(t.pdf,'p. '+t.page+':'+t.line)}
function turnNote(t){return t.note||t.printed_label?`<p class="mini">${esc(t.note||'Printed label: '+t.printed_label)}</p>`:''}
function filterBox(questions){
  const all=k=>[...new Set(questions.map(t=>t[k]).filter(Boolean))].map(x=>[x,x]);
  return selector('speaker','Speaker',[['','All speakers'],...all('speaker')],'')+
    selector('advocate','At the lectern',[['','All advocates'],...all('advocate')],'')+
    selector('topic','Issue',[['','All issues'],...[...new Set(questions.flatMap(t=>t.cues||[]))].sort().map(c=>[c,c])],'')+
    '<label>Find words<input type="search" id="search" placeholder="Search the argument"></label>';
}
function matches(t){
  return (!$('speaker').value||t.speaker===$('speaker').value)&&(!$('advocate').value||t.advocate===$('advocate').value)&&
    (!$('topic').value||t.cues.includes($('topic').value))&&t.text.toLowerCase().includes($('search').value.toLowerCase().trim());
}
function watchFilters(fn){for(const id of ['speaker','advocate','topic','search'])on(id,fn,'input')}


function replay(){
  const turns=record.turns, clip=record.captions, start=Math.max(0,turns.findIndex(t=>t.n===Number(params.get('turn'))));
  const events=new Map(record.events.map(e=>[e.after,e]));
  const sections=record.blocks.map(b=>[b.start,b.name+' · '+(b.rebuttal?'rebuttal':b.amicus?'amicus':b.side)]);
  show(columns(
    `<div class="feature stack"><div class="row">${head('Official recording')}<span class="mini">${stamp(record.seconds)} · ${turns.length} turns</span></div>
    <div id="caption"></div><audio controls hidden preload="none" aria-label="Court audio"></audio>
    <div class="row"><div class="actions">${button('remote','Stream Court audio')}</div>
    ${selector('rate','Speed',[.65,.8,1,1.15,1.3,1.5].map(n=>[n,n+'×']),1)}</div></div>`+
    panel(`<div class="row"><h3>Transcript</h3><label><input type="checkbox" id="follow" checked> Follow audio</label></div><div id="lines" tabindex="0"></div>`,'compact'),
    panel(`${head('Find an exchange')}${selector('chapter','Jump to counsel',[['','Choose an appearance'],...sections],'')}
    ${filterBox(turns)}<div class="row"><span class="mini" id="matchCount"></span>${button('clear','Reset','link')}</div>`)+
    panel(`<p class="mini">Select a timestamp to seek. Timings are approximate. Check printed lines before quoting. Full audio requires an internet connection. The transcript works offline.</p><div class="actions">${link(record.url,'Court PDF')} ${link(record.audio,'Recording')}</div>`)
  ));
  const el=media(),list=$('lines');
  setupAudio(el);
  list.innerHTML=turns.map(t=>`<div class="line" id="t${t.n}"><div class="row">
    <button data-seek="${t.n}">${stamp(t.start)} &nbsp; ${esc(t.speaker)}</button><span class="meta">${pin(t)}</span></div>
    <p>${esc(t.text)}</p>${turnNote(t)}
    <div class="row"><small>${esc(t.quality)}${t.administrative?' · Chair':''}</small>
    ${t.question?`<button data-take="${t.n}">Answer this question →</button>`:''}</div>
    ${events.has(t.n)?`<p class="mini">${esc(events.get(t.n).text)}</p>`:''}</div>`).join('');
  let selected=-1,at=turns[start].start;
  const position=(array,now)=>{
    let l=0,r=array.length-1;
    while(l<r){const m=Math.ceil((l+r)/2);if(array[m].start<=now)l=m;else r=m-1}
    return l;
  };
  function highlight(i,now,force=false){
    const t=turns[i],cue=clip[position(clip,now)],event=events.get(t.n);
    const room=event&&now>=event.start;
    const text=room?event.text:cue?.n===t.n?cue.text:t.text;
    const row=$('t'+t.n);
    $('caption').innerHTML=`<b>${room?'Courtroom':esc(t.speaker)} · ${stamp(now)}</b>${esc(text)}`;
    if(i!==selected||force){
      if(selected>=0)$('t'+turns[selected].n).classList.remove('active');
      selected=i;row.classList.add('active');
      if(!row.hidden&&($('follow').checked||force))list.scrollTop+=row.getBoundingClientRect().top-list.getBoundingClientRect().top-6;
    }
  }
  function seek(n){
    const t=turns[n-1];if(!t)return;
    at=t.start;highlight(n-1,at,true);
    if(el.getAttribute('src'))el.currentTime=at;
  }
  function filter(){
    let count=0;
    for(const t of turns){const ok=matches(t);$('t'+t.n).hidden=!ok;if(ok)count++}
    $('matchCount').textContent=count+' matching turns';
  }
  function clear(){
    for(const k of ['speaker','advocate','topic','search'])$(k).value='';
    filter();
  }
  watchFilters(filter);filter();highlight(start,at,true);
  on('clear',()=>{clear();highlight(selected,at,true)});
  on('chapter',()=>{if($('chapter').value){clear();seek(+$('chapter').value)}},'change');
  on('lines',e=>{const d=e.target.dataset;if(d.seek)seek(+d.seek);if(d.take)go(packet.docket,'practice',d.take)});
  on('remote',()=>{el.hidden=false;playSource(el,at);el.playbackRate=+$('rate').value});
  on('rate',()=>el.playbackRate=+$('rate').value,'change');
  el.ontimeupdate=()=>{at=el.currentTime;highlight(position(turns,at),at)};
  el.onplay=el.onpause=()=>{$('remote').textContent=el.paused?'Stream Court audio':'Pause'};
}
function practice(){
  const qs=record.turns.filter(t=>t.question&&t.jid);
  const favorites=qs.filter(t=>t.clip);
  const preferred=Number(params.get('turn'))||(item.docket==='25-246'?460:0);
  let t=qs.find(x=>x.n===preferred)||qs[0], subset=qs;
  show(columns('<div id="exercise" class="stack"></div>',
    panel(`${head('Question finder')}
    ${favorites.length?selector('verified','Hear a recorded question',[['','Select a justice'],...favorites.map(x=>[x.n,x.speaker.replace(/^(CHIEF )?JUSTICE /,'')+' · p. '+x.page])],t.n):''}
    ${filterBox(qs)}<div class="row">${button('prev','← Back')}<small id="which"></small>${button('next','Next →')}</div>`)+
    panel(`${head('At the lectern')}<p class="mini">Submit your answer before seeing what followed. Try a different answer or move into an original practice exchange.</p><p class="mini">${favorites.length?favorites.length+' checked Court audio clips. ':''}A local synthetic voice reads the other questions. The next speaker stays hidden.</p>`)
  ));
  function ask(row,draft=''){
    cleanup();session=null;
    if(!row){
      if($('verified'))$('verified').value='';
      $('exercise').innerHTML=panel('No matching questions. Try a different speaker, issue or search.');
      $('which').textContent='0 matches';$('prev').disabled=$('next').disabled=true;return;
    }
    t=row;recordedTurn=t;
    const i=subset.indexOf(t);
    $('which').textContent=(i+1)+' of '+subset.length;
    $('prev').disabled=i<=0;$('next').disabled=i>=subset.length-1;
    if($('verified'))$('verified').value=t.clip?t.n:'';
    const preceding=record.turns.slice(Math.max(0,t.n-3),t.n-1);
    const speaker=t.speaker.toLowerCase().replace(/\b\w/g,ch=>ch.toUpperCase());
    $('exercise').innerHTML=`<div class="feature stack">
    <div class="row">${head('Recorded question · p. '+t.page+':'+t.line)}<span class="meta">${esc(t.advocate||'Counsel')} · ${esc(t.amicus?'Amicus':t.side)}</span></div>
    ${portrait(t.jid)}<h2>${esc(speaker)}</h2><blockquote class="quote">${esc(t.text)}</blockquote>
    ${t.clip?`<audio controls preload="metadata" aria-label="Only this question" src="recordings/${esc(t.clip.file)}"></audio>`:''}
    <div class="row">${t.clip?'':button('speak','Read aloud')}${autoControl()}
    <span class="mini">${t.clip?'Court audio':'Synthetic reading'} · Turn ${t.n} · ${esc(t.role)}</span></div>${turnNote(t)}</div>
    <div id="choice" class="stack">${composer()}</div>
    <details class="panel compact"><summary>Previous turns</summary>${preceding.map(x=>`<p class="mini"><b>${esc(x.speaker)}</b> ${esc(x.text)}</p>`).join('')||'Start of argument.'}</details>`;
    paintRobots();
    const clip=media();
    if(clip){
      setupAudio(clip);
      clip.onerror=()=>{if(clip.isConnected)notice('The question audio is unavailable. Use the printed text.')};
      clip.onplaying=()=>notice('');
    }
    function play(){
      if(document.hidden)return;
      if(!clip)return speak({jid:row.jid,question:row.text},packet.panel.find(p=>p.jid===row.jid),speed);
      clip.play().catch(error=>{
        if(!clip.isConnected||error.name==='AbortError')return;
        notice(error.name==='NotAllowedError'?'Choose Play on the recording to hear this question.':'The question audio is unavailable. Use the printed text.');
      });
    }
    connectReader(play);
    connectWriter(answer=>{
      cleanup();
      $('choice').innerHTML=panel(`${head('Your answer')}<p class="note">${esc(answer)}</p>
      <div class="actions">${button('continue','Continue in practice','primary')}${button('compare','Reveal the record')}${button('again','Try again')}</div>`)+'<div id="actual"></div>';
      on('again',()=>ask(t,answer));
      on('continue',()=>branch(t,answer));
      on('compare',()=>{
        stopReader();stopPlayback();
        const seq=record.turns.slice(t.n,t.n+5);
        const first=seq[0];if(!first){$('actual').textContent='End of the recorded argument.';return}
        $('actual').innerHTML=panel(`${head('Historical record · immediate sequence')}<div class="actions">
        ${button('hear','Stream Court audio','primary')}${link(record.audio,'Court recording')}${button('reader','Open replay')}</div>
        <audio id="actualAudio" hidden controls preload="none" aria-label="Recording after the question"></audio>
        <p class="mini">Playback continues in the original recording. Speaker changes and timing are approximate.</p>
        ${seq.map(row=>`<div class="tight rule"><div class="row"><b>${esc(row.speaker)}</b>${pin(row)}</div><p>${esc(row.text)}</p>${turnNote(row)}</div>`).join('')}`);
        $('compare').disabled=true;
        const actual=$('actualAudio');
        setupAudio(actual);
        actual.onplay=actual.onpause=()=>{$('hear').textContent=actual.paused?'Stream Court audio':'Pause'};
        on('hear',()=>{
          actual.hidden=false;
          playSource(actual,actual.currentTime||t.clip?.end||Math.max(t.start,first.start-.65));
        });
        on('reader',()=>go(packet.docket,'replay',t.n));
        $('actual').scrollIntoView({block:'nearest'});
      });
    },draft);
  }
  function change(row){ask(row);$('exercise').scrollIntoView({block:'start'})}
  on('prev',()=>confirmLeave(()=>change(subset[subset.indexOf(t)-1]),true));
  on('next',()=>confirmLeave(()=>change(subset[subset.indexOf(t)+1]),true));
  // A finder edit is provisional until the player agrees to drop a response.
  // Restoring the inputs first also covers Escape and the modal close button.
  const filters=['speaker','advocate','topic','search'];
  let applied=filters.map(()=> '');
  function setFilters(values){filters.forEach((id,i)=>{$(id).value=values[i]})}
  watchFilters(()=>{
    const requested=filters.map(id=>$(id).value);
    setFilters(applied);
    confirmLeave(()=>{
      setFilters(requested);
      applied=requested;
      subset=qs.filter(matches);
      ask(subset[0]);
    },true);
  });
  on('verified',()=>{
    const n=+$('verified').value;
    $('verified').value=t.clip&&subset.includes(t)?t.n:'';
    if(!n)return;
    confirmLeave(()=>{
      applied=filters.map(()=> '');
      setFilters(applied);
      subset=qs;change(qs.find(q=>q.n===n));
    },true);
  },'change');
  ask(t,storedSeed);storedSeed='';
}
function branch(t,answer){
  const normalize=s=>s?.replace(/^Gen\. /,'');
  const index=packet.advocates.findIndex(a=>normalize(a.name)===normalize(t.advocate));
  if(index<0||!packet.panel.some(p=>p.jid===t.jid)){notice('This exchange has no verified practice pairing. Review the recorded sequence instead.');return}
  session=Hearing.begin(packet,{format:'branch',advocate:index,recorded:t});
  Hearing.submit(session,packet,answer);askNext();
}


const clocks=[['estimate','Estimate spoken time'],['voice','Time spoken responses'],['untimed','Untimed']];
const speeds=[[1,'Natural'],[.85,'Slower · 85%'],[.7,'Slower · 70%']];
let speed=1,interruptions=false,interrupted=null;
function briefing(){
  session=null;
  const roles=packet.advocates.map((a,i)=>[i,a.name+' · '+a.role]);
  const seats=packet.panel.map(s=>[s.jid,s.surname]);
  const docs=packet.filings.filter(f=>f.featured);
  show(columns(
    panel(`<div class="row">${head('Rehearse from the briefs')}<span class="badge">Practice only</span></div>
    <p class="quote">${esc(packet.question)}</p>
    <div class="pair">
      ${selector('format','Session',[['short','Three challenges'],['round','Individual round'],['full','Full argument']],'short')}
      ${selector('who','Your role',[...roles,['all','All advocates in order']],0)}
      ${selector('panel','Bench',[['','Full eligible bench'],...seats],'')}
      ${selector('timing','Clock',clocks,'estimate')}
    </div>
    <div id="reserveRow" hidden>${selector('reserve','Reserve for petitioner’s rebuttal',Array.from({length:6},(_,i)=>[i,i?i+' min':'None']),3)}</div>
    <div id="layout" class="strip mini"></div>
    <details><summary>Speech &amp; pacing</summary><div class="stack">
    ${selector('speed','Local reader speed',speeds,speed)}
    <label><input type="checkbox" id="auto" ${automatic?'checked':''}> Play each new question</label>
    <label><input type="checkbox" id="interrupt"> Offer one optional interruption during a long open answer</label>
    <p class="mini">The reader uses local synthetic voices. Short answers go uninterrupted. You can resume a longer answer after the new question.</p></div></details>
    <div class="row">${button('begin','Begin rehearsal →','primary')}<span class="mini">One question at a time</span></div>`)+
    panel(`${head('Case file · '+packet.filings.length+' documents')}<p>${esc(packet.lowerCourt)} · ${esc(packet.decisionBelow)}</p>
    <div class="tight">${docs.map(f=>`<p class="mini">${link(f.url,f.title)} · ${esc(f.date)}</p>`).join('')||'<p class="mini">Check the grant and available briefs before arguing.</p>'}</div>${button('more','Browse all sources','link')}`),
    panel(`${head('Before argument')}<h3>As of ${esc(packet.cutoff)}</h3>
    <p class="mini">Law date and preparation cutoff · ${esc(packet.cutoff)}. Justice evidence through ${esc(packet.evidenceThrough)}. Check later changes independently.</p>
    <p class="mini">${packet.arguments} eligible earlier recordings. The rehearsal omits the target hearing and linked dockets (${esc(packet.excluded.join(', '))}).</p>
    ${link(packet.questionUrl,'Question presented')}`)+
    panel(`${head('Explore the panel')}<div id="panelPreview"></div>
    <p class="mini">Select a seat to review its technique and earlier sources. ${packet.nonparticipation.length?'Excluded by notice · '+esc(packet.nonparticipation.join(', '))+'.':'A roster alone cannot confirm attendance.'}</p>`)
  ));
  function refresh(){
    const full=$('format').value==='full';
    $('who').querySelector('[value=all]').disabled=!full;
    if(!full&&$('who').value==='all')$('who').value=0;
    const list=$('who').value==='all'?packet.advocates:[packet.advocates[+$('who').value]];
    const a=list[0],reserve=full&&a.side==='petitioner'&&!a.amicus;
    $('reserveRow').hidden=!reserve;
    const limit=Hearing.budget(a.minutes,5)/60;
    for(const o of $('reserve').options)o.disabled=+o.value>limit;
    if(+$('reserve').value>limit)$('reserve').value=limit;
    const minutes=reserve?+$('reserve').value:0;
    const description=full?list.map((x,i)=>esc(x.name)+' · '+(x.minutes-(i?0:minutes))+' min'+(x.estimated?' estimated':'')).join('<br>')+
        (minutes?'<br>Petitioner rebuttal · '+minutes+' min':'')+
        '<p class="rule">Opening, open questions and a separate seniority round for each advocate. You may yield early.</p>':
      $('format').value==='short'?'Three challenges with follow-ups. Respond directly, qualify a point or correct an earlier answer.':'The Chief has the first opportunity, followed by eligible associates in seniority order. Any seat can pass.';
    $('layout').innerHTML=description;
    $('panelPreview').innerHTML=bench('',$('panel').value);initBench();
  }
  for(const id of ['format','who','panel','reserve'])on(id,refresh,'change');
  refresh();on('more',documents);
  on('begin',()=>{
    automatic=$('auto').checked;if(automatic)muted=false;speed=+$('speed').value;interruptions=$('interrupt').checked;interrupted=null;
    session=Hearing.begin(packet,{format:$('format').value,advocate:$('who').value,jid:$('panel').value,clock:$('timing').value,reserve:+$('reserve').value});
    askNext();
  });
}
function timingLabel(){return clocks.find(x=>x[0]===session.clockType)[1]}
function askNext(draft='',timing={}){
  if(!session.step)return review();
  const step=session.step, seat=packet.panel.find(p=>p.jid===step.jid),clock=session.clock;
  const phase=Hearing.phases[step.phase],full=session.format==='full',voice=session.clockType==='voice',timed=session.clockType!=='untimed';
  const previous=session.history.at(-1);
  const follow=step.follow?' · Follow-up':'';
  const lead=step.recorded?'Recorded question':seat?'Bench · '+seat.surname:phase;
  const recall=step.callback&&session.history[step.callback-1];
  const elapsedNow=()=>captureTime+(captureStart?(performance.now()-captureStart)/1000:0);
  const reader=seat&&!step.recorded;
  const again=previous?.advocate===step.advocate;
  const last=again&&previous.answer?`<details class="panel compact"><summary>Previous answer · ${esc(previous.advocate)}</summary><p class="note">${esc(previous.answer)}</p></details>`:'';
  const heading=step.recorded?'Historical record':'Original practice'+(seat&&step.phase!=='branch'?' · '+phase:'');
  const schedule=full?session.advocates.map((a,i)=>`<p class="mini">${session.index===i?'• ':''}${esc(a.name)} · ${a.minutes} min${a.estimated?' estimated':''}</p>`).join(''):'';
  show(columns(
    `<section class="feature stack"><div class="row">${head(heading+follow)}<span class="mini">Exchange ${session.history.length+1}</span></div>
    <p class="mini compact-role">${esc(step.advocate)} · ${esc(step.role)}</p>
    ${step.chair?`<p class="mini">${esc(step.chair)}</p>`:''}
    ${portrait(step.jid)}<h2>${esc(lead)}</h2><p class="quote">${esc(step.question)}</p>
    ${reader?`<div class="row"><div class="actions">${button('speak','Read aloud')}${button('repeat','Repeat')}</div><span class="mini">Synthetic voice · ${Math.round(speed*100)}%</span></div>`:''}
    </section>
    <div id="interruption" hidden></div>`+
    composer(step.phase==='opening'?'Invite questions':step.phase==='rebuttal'?'Finish rebuttal':'Answer →')+
    `<div class="actions">${button('pass',step.phase==='opening'?'Yield opening':step.phase==='rebuttal'?'Waive rebuttal':'Pass','link')}
    ${step.phase==='open'?button('yield','Yield to individual questions','link'):''}
    ${session.history.length?button('retryLast','Revise previous answer','link'):''}</div>`+last+(recall&&recall!==previous?`<details class="panel compact"><summary>Earlier answer · exchange ${step.callback}</summary><p class="note">${esc(recall.answer)}</p></details>`:''),
    panel(`${head('At the lectern')}<h3>${esc(step.advocate)}</h3><p class="mini">${esc(step.role)}</p>
    <div id="monitor" class="strip"></div>
    ${full?`<div class="tight">${schedule}${session.reserve?`<p class="mini">Rebuttal set aside · ${stamp(session.reserve)}</p>`:''}</div>`:''}
    <div class="actions">${button('pause','Pause')}${button('end','End & review')}</div>`)+
    panel(`${head('Practice panel')}${bench(step.jid,session.ids.length===1?session.ids[0]:'')}
    ${selector('readSpeed','Reader pace',speeds,speed)}
    ${autoControl()}
    <p class="mini">Responses use wording cues. Confirm corrections in review. ${timed?'Typing and processing delays are excluded.':'No time is deducted.'}</p>`)
  ));
  initBench();
  function read(){
    if(!reader)return;
    speak(interrupted?{jid:step.jid,question:interrupted.question}:step,seat,speed);
  }
  on('repeat',read);
  on('readSpeed',()=>{speed=+$('readSpeed').value;spoken=0;update();if(reader)read()},'change');
  let paused=false;
  function micClock(){
    if(captureStart){stopMic();$('timeVoice').textContent='Resume timing'}
    else{captureStart=performance.now();$('timeVoice').textContent='Stop timing'}
  }
  const live=()=>voice&&elapsedNow()>0?elapsedNow():Hearing.duration($('answer').value,145);
  const reading=()=>interrupted?Hearing.duration(interrupted.question,seat.wpm):seat?(voice&&spoken>0?spoken:Hearing.delivery(step,seat,speed).seconds):0;
  function update(){
    const total=live()+reading()+(interrupted?.priorSeconds||0),remaining=Math.max(0,clock.remaining-total);
    const extra=step.phase==='round', countdown=full&&!extra;
    const value=extra?clock.extra+total:countdown?remaining:total;
    const protectedLeft=Math.max(0,clock.protected-live());
    const message=paused?'Paused':!timed?'Untimed':extra?'Extra questions · outside allotment':
      countdown?(remaining<=0?'Time · finish the pending answer':step.phase==='opening'&&protectedLeft>0?'Protected · '+stamp(Math.ceil(protectedLeft)):remaining<=300?'Five minutes or less':'Time left'):'This exchange';
    $('monitor').className='strip'+(timed&&countdown&&remaining<=300?' warn':'');
    $('monitor').innerHTML=`<b>${message}</b>${timed?`<div class="clock">${stamp(Math.ceil(value))}</div><span class="meta">${voice&&elapsedNow()?'Spoken':'Estimated'} · ${esc(phase)}</span>`:''}`;
    if($('moreOpening'))$('moreOpening').disabled=paused||!$('answer').value.trim()||(timed&&protectedLeft<=0);
    if(!interrupted)$('interruption').hidden=!(interruptions && !paused && step.phase==='open' && step.jid && !step.follow && live()>=30 && remaining>0 && !session.history.some(x=>x.interruption));
  }
  function next(answer,opts={}){
    if(paused)return;
    const elapsed=elapsedNow();
    if(interrupted){
      const prior=interrupted;
      const action={...session.step,phase:'open',issue:'clarification',question:prior.question,answer,interruption:true,mode:session.mode,docket:session.docket,passed:!!opts.pass,remaining:clock.remaining,
        before:{index:session.index,step:session.step,clock:{...clock}}};
      const charge=timed&&!opts.pass?reading()+live():0;
      clock.remaining=Math.max(0,clock.remaining-charge);
      session.history.push({...action,remaining:clock.remaining,elapsed:charge,...Exchange.respond({...action,history:session.history})});
      interrupted=null;askNext(prior.draft,prior);return;
    }
    Hearing.submit(session,packet,answer,{elapsed,spoken:spoken||reading(),speed,...opts});
    askNext();
  }
  connectWriter(next,draft);
  captureTime=timing.captureTime||0;spoken=timing.spoken||0;
  if(voice){
    $('hint').innerHTML=button('timeVoice','Time my speech');
    on('timeVoice',micClock);
  }
  if(step.phase==='opening'){
    $('extra').innerHTML=button('moreOpening','Continue opening');
    on('moreOpening',()=>next($('answer').value.trim(),{continueOpening:true}));
  }
  if(step.phase==='open' && interruptions){
    $('interruption').innerHTML=`<div class="strip row"><span>Pause for a clarification?</span>${button('breakIn','Take question')}</div>`;
    on('breakIn',()=>{
      stopReader();stopMic();
      interrupted={draft:$('answer').value,spoken,captureTime,priorSeconds:reading()+live(),question:'Before you go further, which part of that submission is essential to the judgment?'};
      for(const k of ['end','retryLast','yield','repeat','readSpeed'])if($(k))$(k).hidden=true;
      $('pass').textContent='Skip and resume';
      $('interruption').innerHTML=`<div class="strip stack">${head('Practice · interruption')}<p class="quote">${esc(interrupted.question)}</p><p class="mini">Your draft will return after this answer.</p></div>`;
      captureTime=0;$('answer').value='';$('answer').dispatchEvent(new Event('input'));$('answer').focus();
      if(automatic&&!muted)read();
    });
  }
  on('pause',()=>{
    paused=!paused;stopMic();stopReader();
    for(const id of ['answer','mic','pass','send','yield','timeVoice','speak','repeat','breakIn','readSpeed','autoRead'])if($(id))$(id).disabled=paused;
    $('pause').textContent=paused?'Resume':'Pause';
    if(!paused)$('answer').dispatchEvent(new Event('input'));update();
  });
  on('pass',()=>next('',{pass:true}));
  on('yield',()=>next($('answer').value.trim(),{yieldTime:true,pass:!$('answer').value.trim()}));
  on('end',()=>{stopMic();review({draft:$('answer').value,spoken,captureTime})});
  on('retryLast',()=>retry(session.history.length-1));
  on('answer',update,'input');update();
  if(voice)interval=setInterval(update,250);
  connectReader(read,!timing.spoken);
}
function retry(index){
  const draft=Hearing.rewind(session,index);interrupted=null;
  if(session.step.recorded){storedSeed=draft;params.set('turn',session.step.turn);practice()}
  else askNext(draft);
}
function review(pending={}){
  const rows=session.history;
  const elapsed=rows.reduce((sum,r)=>sum+r.elapsed,0);
  const roles=[...new Set(rows.map(r=>r.advocate))];
  const challenge=roles.map(name=>{
    const role=session.advocates.find(a=>a.name===name);
    const c=packet.review[role.side==='appointed'?'appointed':role.amicus?'amicus':role.side];
    return c?`<div class="tight"><b>${esc(name)}</b><p>${esc(c.text)}</p><div class="mini">${link(c.url,c.title)}</div></div>`:'';
  }).join('');
  function card(r,i){
    const seat=packet.panel.find(p=>p.jid===r.jid);
    const next=rows[i+1],prompt=next?.origin===i+1?next.question:null;
    const replaced=rows.findIndex(t=>t.replaces===i+1);
    const shortened=r.revision&&r.revision.length<r.answer.length&&r.kind!=='retraction';
    const sentence=r.answer.match(/^.{20,}?[.!?](?=\s+[A-Z])/u)?.[0];
    const extract=sentence&&sentence.length<r.answer.length&&!/\b(but|unless|however|except|although|only if|subject to|qualify|correction)\b/i.test(r.answer.slice(sentence.length))&&r.kind==='answer';
    return panel(`<div class="row">${head((i+1)+' · '+(r.recorded?'Recorded question':Hearing.phases[r.phase])+(seat?' · '+seat.surname:''))}<span class="mini">${esc(r.advocate)}</span></div>
      <h3>${esc(r.question)}</h3><p class="note">${esc(r.answer||'Passed')}</p>
      ${replaced>=0?`<p class="notice">Superseded in exchange ${replaced+1}.</p>`:''}
      ${!r.passed?`<div class="strip tight">
      <b>${esc(r.position||r.kind)}</b><p>${esc(r.reason)}</p>
      ${prompt?`<p>Next question · ${esc(prompt)}</p>`:''}
      ${r.callback?`<p>Earlier point · exchange ${r.callback}</p>`:''}
      ${r.citation?`<p>Check counsel’s citation · ${esc(r.citation)}</p>`:`<p>Check the supporting page. No pinpoint was detected.</p>`}
      ${shortened?`<p>Shorter draft · ${esc(r.revision)}</p>`:extract?`<p>Possible shorter opening · ${esc(sentence)} Check that it preserves your qualifications.</p>`:`<p>Try one sentence that gives the answer, the controlling source and the consequence.</p>`}
      </div>`:''}
      <div class="row"><div class="mini">${link(r.source||packet.questionUrl,r.recorded?'Recorded question':r.sourceTitle||'Source')} · ${quantity(Hearing.count(r.answer),'word')} · ${session.clockType==='untimed'?'Untimed':stamp(Math.round(r.elapsed))}</div>
      ${r.interruption?'':`<button data-retry="${i}">Retry here</button>`}</div>`);
  }
  show(columns(panel(`${head('Private practice · debrief')}<h2>${quantity(rows.filter(r=>!r.passed).length,'answer')} · ${quantity(roles.length,'advocate')}</h2>
    <p class="mini">${esc(timingLabel())}${session.clockType!=='untimed'?' · '+stamp(Math.round(elapsed)):''}. Wording cues may miss qualifications. Retrying an answer replaces everything after it.</p>
    <div class="actions">${button('new','New exercise','primary')}${button('export','Save review')}${session.step?button('resume','Resume'):''}</div>`)+rows.map(card).join(''),
    panel(`${head('Test the opposing point')}${challenge||'<p>Answer a question to get feedback.</p>'}`)+
    panel(`${head('Return to the record')}<p class="mini">Historical playback is separate. This exercise never grades agreement with the recorded advocate.</p>
    ${!packet.scheduled?button('historical','Open actual argument'):link(packet.questionUrl,'Question presented')}`)));
  for(const b of document.querySelectorAll('[data-retry]'))b.onclick=()=>retry(+b.dataset.retry);
  on('resume',()=>askNext(pending.draft,pending));
  on('new',()=>confirmLeave(()=>{session=null;if(mode==='practice'){params.set('turn',recordedTurn.n);practice()}else briefing()}));
  on('historical',()=>go(packet.docket,'replay',recordedTurn?.n));
  on('export',()=>{
    const data={docket:packet.docket,mode:session.mode,lawDate:packet.cutoff,evidenceThrough:packet.evidenceThrough,clock:session.clockType,review:packet.review,turns:rows.map(({before,...row})=>row)};
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download=packet.docket+'-practice.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  });
}


function load(path){
  return new Promise((resolve,reject)=>{
    const tag=document.createElement('script');
    tag.src=path;tag.onload=resolve;tag.onerror=()=>reject(Error('Missing '+path+'. Keep the release folder together.'));document.head.append(tag);
  });
}
async function main(){
  on('close',()=>$('modal').close());on('cases',allCases);
  if(!item||!['replay','practice','briefs'].includes(mode))throw Error('Select an indexed case and a valid mode.');
  $('title').textContent=item.title;
  document.title=item.title+' · Oral argument';
  $('docket').textContent='No. '+item.dockets.join(' + ')+'   /   '+(item.scheduled?'Scheduled · ':'')+item.date+'   /   '+item.topic;
  for(const b of document.querySelectorAll('[data-mode]')){
    const choice=b.dataset.mode;
    if(choice===mode)b.setAttribute('aria-current','page');
    b.disabled=item.scheduled&&choice!=='briefs';
    b.onclick=()=>{if(mode!==choice)go(item.docket,choice)};
  }
  await load('briefs/'+item.docket+'.js');
  packet=window.BRIEF_PACKET;
  if(packet?.date!==item.date||packet.docket!==item.docket||packet.cutoff>=item.date||
     packet.evidenceThrough>packet.cutoff||packet.filings.some(f=>f.date>packet.cutoff)||
     !packet.dockets.every(d=>packet.excluded.includes(d))||packet.panel.some(p=>packet.nonparticipation.includes(p.surname)))
    throw Error('The practice packet could not be verified. Check the date and docket.');
  $('resources').innerHTML=button('docs','Case file · '+packet.filings.length+' sources');
  on('docs',documents);on('about',sources);
  if(mode==='briefs')return briefing();
  if(item.scheduled)throw Error('There is no recording for this scheduled case. Use From the briefs.');
  await load('recordings/'+item.docket+'.js');
  record=window.RECORDING;
  if(record?.date!==item.date||record.docket!==item.docket)throw Error('Recording and docket do not match.');
  if(mode==='replay')replay();else practice();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){stopPlayback();stopReader();stopMic()}
});
window.addEventListener('pagehide',cleanup);
tellGame('rehearsal:ready');
main().catch(e=>{$('stage').textContent=e.message;console.error(e)});
