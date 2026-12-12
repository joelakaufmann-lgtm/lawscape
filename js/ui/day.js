import { elapsedDay, timeAt, showMinute, clockText, DAY_MS } from '../day.js';
import { dispatch, sendClosingDay } from '../progress.js';
import { state } from '../state.js';

// Frame deltas drive animation. A separate monotonic sample drives active time.
export function personalDay({paused,online,stop,home,end,notify}) {
  const clock=document.getElementById('dome-clock'), warning=document.getElementById('night-warning');
  const fade=document.getElementById('day-fade');
  let last=null, active=0, sent=0, locked=false, day=0, runId='', pending=false;
  function render() {
    const minute=timeAt(active);
    showMinute(minute);
    const text='Day '+day+' · '+clockText(minute);
    clock.hidden=!state.apprenticeship.cosmetics.includes('watch-gold');
    if(clock.textContent!==text) clock.textContent=text;
    warning.hidden=minute<1500 || locked;
    const cue=minute>=1530?'1:30 AM · Bed by 2 AM!':'1 AM · Get to bed before 2 AM.';
    if(warning.firstChild.textContent!==cue)warning.firstChild.textContent=cue;
  }
  warning.querySelector('button').onclick=()=>{if(!locked&&!paused())home(false);};
  function reset() {
    day=state.clock.day; runId=state.runId; last=null;
    active=sent=elapsedDay(state.clock); render();
  }
  function payload(type) {
    return {type,day,runId,elapsed:Math.min(DAY_MS,Math.floor(active))};
  }
  function flush(beacon=false) {
    if(locked||!day||active<=sent||state.runStatus==='ended')return;
    const a=payload('day_checkpoint');
    if(beacon&&online()){sendClosingDay(a);return;}
    if(pending||a.elapsed<=sent)return;
    pending=true; sent=a.elapsed;
    dispatch(a).then(()=>{
      pending=false;
      // A menu may have opened while the previous sample was in flight.
      if(last===null && !document.hidden && day===a.day && runId===a.runId)flush();
    },()=>{
      pending=false;
      if(day===a.day && runId===a.runId)sent=elapsedDay(state.clock);
    });
  }
  async function finish(sleep=false) {
    if(locked || !day)return;
    locked=true; last=null; stop();
    warning.hidden=true;
    fade.textContent=active>=DAY_MS?'2 AM · You passed out.':'Good night, Mars.';
    fade.hidden=false;
    const request=payload(sleep?'sleep':'day_checkpoint');
    try {
      const {result}=await dispatch(request);
      if(state.runStatus==='ended')return end();
      if(state.clock.day===day) {
        // Server accepted only part of a delayed clock sample.
        active=sent=elapsedDay(state.clock);
        return;
      }
      const message=result.late?'−'+result.loss+' Ethics · You woke at home.':result.healed?'+'+result.healed+' Ethics · A new day.':'A new day at The Tudor.';
      fade.textContent='6 AM · '+message;
      home(true);
      reset();
      await new Promise(resolve=>setTimeout(resolve,matchMedia('(prefers-reduced-motion: reduce)').matches?350:1050));
    } catch(error) {
      if(state.runStatus==='ended')return end();
      if(state.clock.day!==day) {home(true);reset();}
      else {notify(error.message);sent=elapsedDay(state.clock);}
    } finally {
      locked=false; fade.hidden=true; last=null;
    }
  }
  function tick(stamp=performance.now(),hide=false) {
    if(locked)return;
    if(day!==state.clock.day || runId!==state.runId) {reset();home(true);}
    const freeze=hide || paused();
    if(last!==null)active=Math.min(DAY_MS,active+Math.max(0,stamp-last));
    const wasActive=last!==null;
    last=freeze?null:stamp;
    render();
    if(active>=DAY_MS){finish();return;}
    if(hide||freeze&&wasActive||active-sent>=5000)flush(hide);
  }
  function sleep(){
    // Include the interval since the last animation frame, even at 1:59:59.
    tick();
    if(!locked)return finish(true);
  }
  return {reset,tick,sleep,busy:()=>locked};
}
