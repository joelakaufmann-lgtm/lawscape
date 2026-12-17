import { argumentRecording } from '../audio/argument.js';
import { PROCESSION_MS } from '../data/gallery.js';
import { ARGUMENT_CHAPTERS, ARGUMENT_CUES, ARGUMENT_SECONDS, ARGUMENT_SPEAKERS, argumentCueAt, argumentTime } from '../data/argument.js';
import { COUNSEL } from '../entities/advocates.js';
import { argumentGallery } from '../world/argument-gallery.js';

const title = 'Learning Resources, Inc. <i>v.</i> Trump';
const companion = 'With Trump v. V.O.S. Selections, Inc. · Nos. 24-1287 &amp; 25-250';
const sources = `<a href="https://www.supremecourt.gov/oral_arguments/audio/2025/24-1287" target="_blank" rel="noopener">U.S. Supreme Court audio ↗</a>
  <a href="https://www.supremecourt.gov/oral_arguments/argument_transcripts/2025/24-1287_2260.pdf#page=5" target="_blank" rel="noopener">Official transcript ↗</a>`;
const assetPath = file => 'assets/mars/learning-resources/' + file;

// The standalone copy and the game use the same entrance and hearing.
export function openArgumentDesk(options) {
  const {runId, online=false, muted=false, asset=assetPath, onStart, onClose, onVisit, onPractice, direct}=options;
  if (document.querySelector('.argument[open]')) return;
  const dialog=document.createElement('dialog');
  dialog.className='argument';
  dialog.setAttribute('aria-labelledby','argument-heading');
  const bookmark='lawscape:24-1287:full-v1:'+runId;
  let resume=0, dispose, started=false;
  try { resume=Number(localStorage.getItem(bookmark)); } catch { /* optional */ }
  const saved=!online && resume>0 && resume<ARGUMENT_SECONDS-1;
  const startLabel=saved?'Resume at '+argumentTime(resume):'Yes, start the argument';
  const firmLabel=options.session?.()?'Join the argument in progress':'Yes, start the argument';
  dialog.innerHTML=`
    <section class="arg-offer">
      <div id="argument-heading" class="arg-rubric" tabindex="-1" autofocus>Great Hall &nbsp; / &nbsp; Information Desk</div>
      ${options.onRehearse?`<section class="arg-moot">
        <h2>Simulated oral argument</h2>
        ${options.onLiveMoot?`<p data-live-info></p>
          <button type="button" class="arg-primary" data-live-moot></button>`:''}
        <p>Private practice · Ask Supreme Court · 27 cases</p>
        <div class="arg-choices">
          <button type="button" data-rehearse>Take the lectern</button>
          <button type="button" data-briefs>From the briefs</button>
        </div>
      </section>`:''}
      <h1>${title}</h1>
      <p class="arg-meta">${companion}</p>
      <div class="arg-cast"></div>
      <div class="arg-invite">
        <div class="arg-rubric">November 5, 2025 &nbsp; · &nbsp; Full oral argument &nbsp; · &nbsp; 2 hr 39 min</div>
        <h2>Attend the oral argument?</h2>
        <p>Take a seat in the gallery. Hear the original Supreme Court recording and follow the transcript through all three arguments and the federal rebuttal.</p>
        ${online?'<p class="arg-notice">You’ll sit together in the firm’s courtroom. Everyone hears the same moment.</p>':''}
        <div class="arg-choices">
          <button type="button" class="arg-primary" data-start>${online?firmLabel:startLabel}</button>
          ${saved?'<button type="button" data-restart>Start over</button>':''}
          ${options.onVega?'<button type="button" data-vega>Vega v. Movemo · Interactive appeal</button>':''}
          ${onPractice?'<button type="button" data-practice>Start oral argument · Mars practice</button>':''}
          <button type="button" data-visit>Visiting the Court</button>
          ${options.onRequest?'<button type="button" data-request>Request an oral argument</button>':''}
          <button type="button" data-close>Not now</button>
        </div>
      </div>
    </section>`;
  const get=sel=>dialog.querySelector(sel);
  for(const {id,name,side} of COUNSEL) {
    const figure=document.createElement('figure');
    const image=new Image();
    image.alt='';
    image.src=asset(id+'.webp');
    figure.innerHTML='<figcaption>'+name+'<small>'+side+'</small></figcaption>';
    figure.prepend(image);
    get('.arg-cast').append(figure);
  }
  function close(next,forced=false) {
    if (!dialog.isConnected) return;
    dispose?.();
    dialog.close();
    dialog.remove();
    onClose(started,forced);
    next?.();
  }
  function start(at) {
    if (started || !dialog.open) return;
    started=true;
    onStart?.();
    dialog.classList.add('arg-playing');
    dispose=mountPlayer(dialog,options,asset,muted,at,bookmark,()=>close());
  }
  get('[data-start]').onclick=()=>start(saved?resume:0);
  if(saved) get('[data-restart]').onclick=()=>start(0);
  get('[data-close]').onclick=()=>close();
  if(options.onVega)get('[data-vega]').onclick=()=>close(options.onVega);
  function refreshLive() {
    if (!options.onLiveMoot || started) return;
    const moot = options.moot?.();
    const busy = !!options.session?.();
    const button = get('[data-live-moot]');
    button.disabled = busy;
    button.textContent = moot ? 'Watch live' : online ? 'Host live argument' : 'Argue in court';
    get('[data-live-info]').textContent = busy ? 'The recorded hearing is using the courtroom.'
      : moot ? moot.name + ' is arguing No. ' + moot.docket + '. Join the gallery to hear Court clips and synthetic voices and read counsel’s answers.'
      : 'Stand at the lectern, hear the robot Justices and type your answers.' + (online ? ' Other players can join the gallery.' : '');
    get('[data-start]').disabled = !!moot;
    get('[data-start]').textContent = moot ? 'Recording available after the live argument' : online ? (busy ? 'Join the argument in progress' : startLabel) : startLabel;
  }
  if(options.onLiveMoot && !direct) {
    get('[data-live-moot]').onclick = () => close(options.onLiveMoot);
    refreshLive();
  }
  if(options.onRehearse) {
    get('[data-rehearse]').onclick=()=>{dispose=options.onRehearse('practice')};
    get('[data-briefs]').onclick=()=>{dispose=options.onRehearse('briefs')};
  }
  if(onPractice) get('[data-practice]').onclick=()=>close(onPractice);
  get('[data-visit]').onclick=()=>close(onVisit);
  const request=get('[data-request]');
  if(request)request.onclick=()=>options.onRequest(dialog,request);
  dialog.oncancel=event=>{event.preventDefault();close();};
  dialog.onkeydown=event=>event.stopPropagation();
  document.body.append(dialog);
  dialog.showModal();
  dialog.scrollTop=0;
  if(direct)start(0);
  return Object.assign(() => close(null,true), {refreshLive});
}

function mountPlayer(dialog, options, asset, muted, at, bookmark, leave) {
  const {online}=options;
  dialog.innerHTML=`
    <header class="arg-head">
      <div>
        <div class="arg-rubric">Supreme Court of Mars &nbsp; / &nbsp; November 5, 2025</div>
        <h1 id="argument-heading">${title}</h1>
        <p class="arg-meta">${companion}</p>
      </div>
      <div class="arg-exit"><span data-sol hidden></span><button type="button" data-leave>${online?'Leave courtroom':'Return to desk'}</button></div>
    </header>
    <div class="arg-layout">
      <section class="arg-stage" aria-label="Courtroom">
        <div class="arg-scene">
          <canvas role="img" aria-label="The Supreme Court of Mars. Walk with counsel, then sit in the public gallery facing the nine robot justices."></canvas>
          <div class="arg-views" aria-label="Camera view" hidden>
            <button type="button" data-view="room" aria-pressed="true">Courtroom</button>
            <button type="button" data-view="bench" aria-pressed="false">Bench</button>
            <button type="button" data-view="gallery" aria-pressed="false">Gallery</button>
          </div>
          <div data-audience hidden></div>
        </div>
        <div class="arg-caption">
          <div class="arg-rubric"><span data-speaker></span><span data-source></span></div>
          <p data-words></p>
        </div>
        <div class="arg-controls">
          <div class="arg-progress">
            <time>0:00</time>
            <input aria-label="Argument position" type="range" min="0" max="${ARGUMENT_SECONDS}" step="0.001" value="0">
            <span>${argumentTime(ARGUMENT_SECONDS)}</span>
          </div>
          <div class="arg-transport">
            <button type="button" data-play class="arg-primary">Play</button>
            <button type="button" data-step="-10" aria-label="Back 10 seconds">−10s</button>
            <button type="button" data-step="10" aria-label="Forward 10 seconds">+10s</button>
            <button type="button" data-mute>Mute</button>
            <input type="range" aria-label="Recording volume" min="0" max="1" step=".05" value="1">
            <select aria-label="Playback speed">${[.75,1,1.25,1.5,2].map(n=>'<option value="'+n+'"'+(n===1?' selected':'')+'>'+n+'×</option>').join('')}</select>
          </div>
          <p data-error role="alert" hidden>Audio unavailable. Select Retry or open the Court recording below.</p>
        </div>
        <footer>${sources}<span>LawScape reconstruction</span></footer>
      </section>
      <section class="arg-script" aria-label="Synchronized transcript">
        <header><h2>Transcript</h2><button type="button" data-follow aria-pressed="true">Following</button></header>
        <select data-chapter aria-label="Argument section" disabled>
          ${ARGUMENT_CHAPTERS.map(({label,counsel,start},index)=>`<option value="${index}">${argumentTime(start)} · ${label} · ${counsel[0].toUpperCase()+counsel.slice(1)}</option>`).join('')}
        </select>
        <input type="search" aria-label="Search transcript" placeholder="Find words or a speaker">
        <div class="arg-lines" tabindex="0" role="region" aria-label="Select a line to seek"></div>
        <small>Heritage Reporting Corporation · pp. 4–191</small>
      </section>
    </div>`;
  const get=sel=>dialog.querySelector(sel);
  const chapter=get('[data-chapter]');
  const play=get('[data-play]'), scrub=get('.arg-progress input'), time=get('time');
  const speaker=get('[data-speaker]'), words=get('[data-words]'), source=get('[data-source]');
  const list=get('.arg-lines'), search=get('[type=search]'), follow=get('[data-follow]');
  const mute=get('[data-mute]'), volume=get('.arg-transport input'), error=get('[data-error]');
  const gallery=argumentGallery(get('canvas'),{...options,failed:leave});
  const cameras=get('.arg-views'),audience=get('[data-audience]'),sol=get('[data-sol]');
  for(const button of dialog.querySelectorAll('[data-view]'))button.onclick=()=>{
    gallery.setView(button.dataset.view);
    animateUntil=performance.now()+800;
    for(const other of cameras.children)other.setAttribute('aria-pressed',String(other===button));
  };
  let waiting=true,leaving=false,liveSeconds=0,animateUntil=0,lastRender=-Infinity,notice='',lastAudioCheck=0;
  const transport=[...dialog.querySelectorAll('[data-step],.arg-progress input,.arg-transport select')];
  for (const control of transport) {
    control.disabled=true;
    if(online && control!==scrub)control.hidden=true;
  }
  if(online)list.setAttribute('aria-label','Shared transcript');
  play.textContent=online?'Entering…':'Skip walk';
  play.disabled=!!online;
  const audio=argumentRecording(asset,muted,()=>sync(true),()=>{error.hidden=false;});
  let frame=0, active, following=true, closed=false, lastSaved=-1;
  const rows=new Map();
  const empty=document.createElement('p');
  empty.textContent='No matching lines.';
  empty.hidden=true;
  for(const cue of ARGUMENT_CUES) {
    const row=document.createElement('button');
    row.type='button';
    row.innerHTML='<b>'+argumentTime(cue.start)+' &nbsp; '+ARGUMENT_SPEAKERS[cue.speaker]+'</b>';
    row.append(' '+cue.text);
    if(online)row.disabled=true;
    else row.onclick=()=>seek(cue.start);
    rows.set(cue,row);
    list.append(row);
  }
  list.append(empty);
  function center() {
    const row=rows.get(active);
    if(row && !row.hidden) list.scrollTop=row.offsetTop-(list.clientHeight-row.offsetHeight)/2;
  }
  function track(value) {
    following=value;
    follow.setAttribute('aria-pressed',String(value));
    follow.textContent=value?'Following':'Follow';
    if(value) center();
  }
  function filter() {
    const query=search.value.trim().toLowerCase();
    let count=0;
    for(const row of rows.values()) {
      row.hidden=!row.textContent.toLowerCase().includes(query);
      if(!row.hidden) count++;
    }
    empty.hidden=!!count;
    list.scrollTop=0;
    track(!query);
  }
  search.oninput=filter;
  follow.onclick=()=>{
    if(following) track(false);
    else {search.value='';filter();}
  };
  for(const type of ['wheel','touchmove','keydown']) list.addEventListener(type,()=>track(false),{passive:true});
  list.onpointerdown=e=>{if(e.target===list) track(false);};
  function savePosition() {
    if(online || waiting || (audio.readyState===0 && !audio.ended)) return;
    try {
      if(audio.ended || audio.currentTime<1 || audio.currentTime>=ARGUMENT_SECONDS-1) localStorage.removeItem(bookmark);
      else localStorage.setItem(bookmark,String(audio.currentTime));
    } catch { /* Playback still works without browser storage. */ }
  }
  function sync(force=false) {
    if (closed || waiting || leaving) return;
    // Caption exactly what is coming out of this device. When a browser has
    // blocked or stalled sound the captions can still follow the firm.
    const silent=audio.paused || audio.seeking || audio.readyState<2;
    const seconds=Math.min(ARGUMENT_SECONDS,online && silent?liveSeconds:audio.currentTime);
    const done=audio.ended || seconds>=ARGUMENT_SECONDS;
    const cue=done?null:argumentCueAt(seconds);
    if(cue!==active || force) {
      rows.get(active)?.removeAttribute('aria-current');
      active=cue;
      rows.get(cue)?.setAttribute('aria-current','true');
      if(following) center();
      speaker.textContent=done?'Argument complete':cue?ARGUMENT_SPEAKERS[cue.speaker]:'';
      words.textContent=done?'The case has been submitted. Thank you for attending.':cue?.text||'';
      source.textContent=cue?'Tr. '+cue.source:'';
    }
    if(Math.abs(scrub.valueAsNumber-seconds)>.02 || force)scrub.value=seconds;
    const clock=argumentTime(seconds);
    if(force || time.textContent!==clock) {
      time.textContent=clock;
      scrub.setAttribute('aria-valuetext',clock+' of '+argumentTime(ARGUMENT_SECONDS));
      const section=ARGUMENT_CHAPTERS.findLastIndex(c=>seconds>=c.start);
      if(chapter.selectedIndex!==section)chapter.selectedIndex=section;
    }
    const loading=!audio.paused && audio.readyState<2;
    const label=online && done?'Finished':!error.hidden?'Retry':online?(audio.paused?'Listen live':loading?'Loading…':'Live'):done?'Replay':audio.paused?'Play':'Pause';
    if(!online && loading!==!!play.title)play.title=loading?'Loading recording…':'';
    const disabled=!!online && (done || (!audio.paused && error.hidden));
    if(play.disabled!==disabled)play.disabled=disabled;
    if(play.textContent!==label) play.textContent=label;
    const interval=Math.floor(seconds/5);
    if(lastSaved!==interval) {lastSaved=interval;savePosition();}
  }
  function paint(now) {
    if(closed)return;
    frame=requestAnimationFrame(paint);
    if(leaving){
      if(gallery.walkOut(now))leave();
      return;
    }
    // The shared clock keeps moving during buffering and local muting.
    if(now-lastRender>=(waiting?16:now<animateUntil?32:105)){
      lastRender=now;
      const localTime=options.clockLabel?.();
      if(localTime && sol.textContent!==localTime){sol.textContent=localTime;sol.hidden=false;}
      const scene=gallery.render(now,active?.speaker,waiting?at:audio.currentTime);
      if(scene.moving)animateUntil=now+250;
      cameras.hidden=get('canvas').dataset.phase==='hall';
      if(scene.waiting && waiting) {
        if(scene.notice!==notice){
          notice=scene.notice;
          speaker.textContent=cameras.hidden?'Great Hall':'All rise';
          words.textContent=notice;
          source.textContent='Before argument';
        }
        return;
      }
      if(online && scene.seconds!==undefined)liveSeconds=Math.max(0,scene.seconds);
      if(online) {
        const people=scene.names?'With '+scene.names:'';
        if(audience.textContent!==people)audience.textContent=people;
        audience.hidden=!people;
      }
      if(waiting){
        waiting=false;
        chapter.disabled=!!online;
        for(const control of transport)control.disabled=!!online;
        if(online)audio.currentTime=liveSeconds;
        if(!document.hidden)listen();
        sync(true);
      }
      if(online && !audio.paused && now-lastAudioCheck>500){
        lastAudioCheck=now;
        if(liveSeconds<ARGUMENT_SECONDS-.4 && !audio.seeking && Math.abs(audio.currentTime-liveSeconds)>.15)audio.currentTime=liveSeconds;
      }
    }
    sync();
  }
  function seek(seconds) {
    if(waiting || online)return;
    animateUntil=performance.now()+300;
    audio.currentTime=Math.max(0,Math.min(ARGUMENT_SECONDS,seconds));
    sync(true);
  }
  function listen() {
    const retry=!error.hidden;
    error.hidden=true;
    if(online){
      if(liveSeconds>=ARGUMENT_SECONDS)return;
      audio.currentTime=liveSeconds;
    } else if(audio.ended) seek(0);
    audio.play(retry);
    sync(true);
  }
  function soundLabel() {
    mute.textContent=audio.muted?'Unmute':'Mute';
    volume.value=audio.muted?0:audio.volume;
  }
  function pauseOnHide() {
    if(document.hidden) {audio.pause();savePosition();}
    else if(online && !waiting && !leaving) {lastRender=-Infinity;listen();}
  }
  function stop() {
    if(closed) return;
    closed=true;
    savePosition();
    audio.pause();
    cancelAnimationFrame(frame);
    gallery.stop();
    document.removeEventListener('visibilitychange',pauseOnHide);
    audio.dispose();
  }
  get('[data-leave]').onclick=()=>{
    if(leaving)return leave();
    leaving=true;
    savePosition();audio.pause();
    get('[data-leave]').textContent='Skip exit';
    for(const part of ['.arg-script','.arg-controls','.arg-views'])get(part).inert=true;
    cameras.hidden=true;
    get('[data-words]').textContent='You leave the gallery through the courtroom doors.';
    get('[data-speaker]').textContent='Returning to the Great Hall';
    get('[data-source]').textContent='';
  };
  play.onclick=()=>waiting?gallery.skip():(audio.paused || !error.hidden ? listen() : audio.pause());
  for(const step of dialog.querySelectorAll('[data-step]')) step.onclick=()=>seek(audio.currentTime+Number(step.dataset.step));
  scrub.oninput=()=>seek(Number(scrub.value));
  chapter.onchange=()=>{
    search.value='';filter();
    seek(ARGUMENT_CHAPTERS[chapter.selectedIndex].start);
  };
  get('.arg-transport select').onchange=e=>{audio.playbackRate=Number(e.target.value);};
  mute.onclick=()=>{audio.muted=!audio.muted; if(!audio.volume)audio.volume=1;soundLabel();};
  volume.oninput=()=>{audio.volume=Number(volume.value);audio.muted=!audio.volume;soundLabel();};
  dialog.onkeydown=e=>{
    e.stopPropagation();
    if(leaving || e.target.matches('input,select') || e.metaKey || e.altKey || e.ctrlKey) return;
    if(e.key.toLowerCase()==='m') mute.click();
    if(e.key==='ArrowLeft'||e.key==='ArrowRight') {e.preventDefault();seek(audio.currentTime+(e.key==='ArrowLeft'?-10:10));}
  };
  document.addEventListener('visibilitychange',pauseOnHide);
  const current=options.session?.();
  audio.currentTime=current?Math.max(0,(current.now-current.startedAt-PROCESSION_MS)/1000):at;
  soundLabel();
  sync(true);
  dialog.scrollTop=0;
  play.focus({preventScroll:true});
  frame=requestAnimationFrame(paint);
  return stop;
}
