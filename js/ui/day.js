import { now } from '../clock.js';
import { sfx } from '../audio/music.js';
import { SOL_MS,firmSol,showWeather,storm,elapsedDay, timeAt, showMinute, clockText, DAY_MS } from '../day.js';
import { dispatch, sendClosingDay } from '../progress.js';
import { state } from '../state.js';

// Frame deltas drive animation. A separate monotonic sample drives active time.
export function personalDay({paused,online,stop,home,end,notify,wake}) {
  const clock=document.getElementById('dome-clock'), warning=document.getElementById('night-warning');
  const fade=document.getElementById('day-fade');
  let last=null, active=0, sent=0, locked=false, day=0, runId='', pending=false;
  let world=null,checking=false,lastSync=0,alerted='';
  const alert=document.getElementById('storm-alert');
  function render() {
    const minute=timeAt(active);
    showMinute(minute);
    const shared=world&&online()?firmSol(world,now()):null;
    const rested=shared&&state.restedDawn===shared.dawn;
    showWeather(shared?shared.age:(day-1)*SOL_MS+active);
    const weather=storm();
    alert.hidden=!weather;
    if(weather){
      if(alert.textContent!==weather.label)alert.textContent=weather.label;
      const key='dome-front-'+(shared?'firm':state.runId)+'-'+weather.week;
      if(key!==alerted){
        alerted=key;
        try{if(!localStorage.getItem(key)&&weather.minutes<10)sfx('storm');localStorage.setItem(key,'1');}catch{}
      }
    }
    const text='Sol '+day+' · '+clockText(minute)+(rested?' · Rested for tonight':'');
    clock.hidden=false;
    clock.classList.toggle('late',minute>=1500&&minute<1560&&!rested);
    if(clock.textContent!==text) clock.textContent=text;
    warning.hidden=minute<1500||minute>=1560||rested||locked;
    if(!warning.hidden){
      const reading=!!paused();
      warning.querySelector('button').hidden=reading;
      warning.classList.toggle('reading',reading);
    }
    const cue=minute>=1530?'1:30 AM · Bed by 2 AM!':'Time for bed. Get home before 2 AM.';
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
      if(result.late){
        await home(true);
        reset();
        wake(result);
        return;
      }
      const message=result.healed?'+'+result.healed+' Ethics · A new day.':'A new day at The Tudor.';
      fade.textContent='6 AM · '+message;
      await home(true);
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
  async function sync(rest=false){
    if(!online()||!world||checking&&!rest)return;
    checking=true;lastSync=now();
    try{
      const {result,ended}=await dispatch({type:rest?'sleep':'day_checkpoint',day,runId:state.runId});
      if(ended||state.runStatus==='ended')return end();
      if(result.late){
        stop();await home(true);wake(result);
      }else if(rest)notify(result.rested?'Rested for tonight'+(result.healed?' · +'+result.healed+' Ethics':''):'Rest again after dawn.');
    }catch(e){if(rest)notify(e.message);}
    finally{checking=false;}
  }
  function tick(stamp=performance.now(),hide=false) {
    if(locked)return;
    if(online()){
      if(!world)return;
      const t=now(),s=firmSol(world,t);
      day=s.day;active=s.elapsed;render();
      if(!checking && (t-lastSync>20000||t-lastSync>500&&
        (s.elapsed>=DAY_MS&&state.checkedDawn!==s.dawn||s.day!==state.clock.day)))sync();
      return;
    }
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
    if(online())return sync(true);
    // Include the interval since the last animation frame, even at 1:59:59.
    tick();
    if(!locked)return finish(true);
  }
  return {sync,share:data=>{world=data;lastSync=0;},reset,tick,sleep,busy:()=>locked};
}
