import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, normalizeSave } from '../js/state.js';
import { applyAction } from '../js/actions.js';
import { firmSol, nightAt, weatherAt, SOL_MS, MINUTE_MS, DAY_MS } from '../js/day.js';
import { reelState } from '../js/dome-life.js';
import { DEPOSITION_FILE_IDS, DEPOSITION_JURISDICTIONS, currentQuestion, flawKey, exhibitsIntroduced } from '../js/deposition.js';
import { callFeedback } from '../js/ui/deposition.js';
import { reviewGroups } from '../js/deposition-ledger.js';
import { freshDoc, settleFirmNight } from '../server/account-logic.mjs';
import { createRoom, onConnect, onMessage, onLeave, onProgress } from '../server/room-logic.mjs';
import { expectedPosition, walkable } from '../server/movement.mjs';
import { ZONES, connectedRooms } from '../js/world/zones.js';
import { judgeBrief } from '../js/ui/chambers.js';
import { assignedDesk } from '../js/online/protocol.js';

const epoch=1700000000000;
const world={epoch,firstDay:7,age:0,joinedAt:epoch,first:true};
const act=(p,a,now=epoch,ctx={})=>applyAction(p,a,{now,...ctx}).result;
const start=()=>{
  const p=freshState();
  act(p,{type:'create_character',name:'Toni'});
  return p;
};
const sync=(p,elapsed,type='day_checkpoint',w=world)=>act(p,{type,runId:p.runId},epoch+elapsed,{world:w,online:true});
const stage=(p,op,now=epoch)=>act(p,{type:'deposition_stage',op},now);

test('a sol spans 24h39 accelerated minutes, local midnight, 2 AM and 6 AM',()=>{
  assert.equal(SOL_MS,1109250);
  assert.equal(nightAt(world,epoch).next,epoch+DAY_MS);
  for(const [ms,day,minute] of [[0,7,360],[360*MINUTE_MS,7,720],[1140*MINUTE_MS,7,1500],
    [DAY_MS,7,1560],[SOL_MS-1,7,1799],[SOL_MS,8,360]]){
    const s=firmSol(world,epoch+ms);
    assert.deepEqual([s.day,s.minute],[day,minute]);
  }
  assert.equal(nightAt(world,epoch+DAY_MS).next,epoch+DAY_MS+SOL_MS);
  const fronts=new Map();
  for(let m=0;m<21*1440;m++){
    const weather=weatherAt(m*MINUTE_MS);
    if(!weather)continue;
    if(!fronts.has(weather.week))fronts.set(weather.week,[]);
    fronts.get(weather.week).push(m);
  }
  assert.equal(fronts.size,3);
  for(const front of fronts.values()){
    assert.equal(front.length,60);
    assert.equal(front.at(-1)-front[0],59);
    assert.equal(weatherAt(front[20]*MINUTE_MS).level,1);
    const restart={...world,age:front[15]*MINUTE_MS};
    assert.deepEqual(weatherAt(firmSol(restart,epoch+5*MINUTE_MS).age),weatherAt(front[20]*MINUTE_MS));
  }
});

test('online rest protects only its owner and only until the next sol',()=>{
  const a=start(),b=start();
  for(const p of [a,b])sync(p,0);
  assert.equal(sync(a,100,'sleep').rested,true);
  a.zone=b.zone='law_school';
  assert.equal(sync(a,DAY_MS).late,false);
  assert.equal(a.zone,'law_school');
  assert.equal(sync(b,DAY_MS).loss,10);
  assert.equal(b.zone,'apartment');
  assert.equal(sync(b,DAY_MS+500).late,false);
  assert.equal(sync(a,SOL_MS).rested,false);
  assert.equal(sync(a,SOL_MS+DAY_MS).loss,10);
  assert.equal(a.incidents.length,1);
  const c=start();
  assert.equal(sync(c,DAY_MS+1,'day_checkpoint',{...world,first:false,joinedAt:epoch+DAY_MS+1}).late,false);
  assert.equal(c.checkedDawn,epoch);
  assert.throws(()=>sync(c,SOL_MS,'sleep',{...world,guest:true}),/own apartment/);
});

test('a solo pass-out draws 10–200 gold inclusively, at most once, with no debt',()=>{
  for(const [balance,rolls,expected] of [[700,[0,0],10],[700,[.3,.99999],200],[23,[0,.99999],23],[10,[0,0],10],[9,[],0],[700,[1/3],0]]){
    const p=start();p.zone='street';p.gold=balance;
    const request={type:'day_checkpoint',day:p.clock.day,runId:p.runId,elapsed:DAY_MS};
    const rng=()=>{assert.ok(rolls.length);return rolls.shift();};
    const result=act(p,request,epoch+DAY_MS,{rng});
    assert.equal(result.goldLoss,expected);
    assert.equal(p.gold,balance-expected);
    assert.equal(p.zone,'apartment');
    assert.equal(p.incidents.at(-1).goldLoss||0,expected);
    assert.equal(act(p,request,epoch+DAY_MS+1,{rng}).stale,true);
    assert.equal(p.incidents.length,1);
    assert.equal(rolls.length,0);
  }
});

test('a firm night alarm persists the wallet notice through reload and never rerolls on reconnect',()=>{
  const doc=freshDoc('alarm@example.test',epoch),p=doc.character=start();
  sync(p,0);p.zone='lq_lab';p.gold=301;
  const rolls=[.05,.999];
  const rng=()=>{assert.ok(rolls.length);return rolls.shift();};
  const alarm=settleFirmNight(doc,world,epoch+DAY_MS,rng);
  assert.equal(alarm.goldLoss,200);
  assert.equal(settleFirmNight(doc,world,epoch+DAY_MS+1,rng),null);
  const q=normalizeSave(JSON.parse(JSON.stringify(doc.character)));
  assert.equal(sync(q,DAY_MS+2).goldLoss,200);
  assert.equal(sync(q,DAY_MS+3).late,false);
  assert.deepEqual([q.zone,q.gold,q.ethics,q.incidents.length],['apartment',101,90,1]);
  assert.equal(q.nightNotice,undefined);
});

test('a sleeping tab and an alarm settle one penalty, pause the table and retire one run',()=>{
  const doc=freshDoc('test@example.test',epoch),p=doc.character=start();
  sync(p,0);
  p.zone='conference_room';
  act(p,{type:'deposition_start',mode:'defend'});
  stage(p,'ready',epoch+DAY_MS-13000);
  assert.equal(settleFirmNight(doc,world,epoch+DAY_MS).loss,10);
  assert.equal(settleFirmNight(doc,world,epoch+DAY_MS+1),null);
  assert.equal(p.deposition.paused,true);
  assert.equal(p.deposition.remaining,7000);
  assert.equal(sync(p,DAY_MS+2).late,true);
  assert.equal(sync(p,DAY_MS+3).late,false);
  assert.equal(p.ethics,90);
  p.ethics=4;
  assert.equal(settleFirmNight(doc,world,epoch+SOL_MS+DAY_MS).loss,4);
  assert.equal(p.zone,'jail');
  const cell=ZONES.jail.props.find(prop=>prop.type==='cell');
  assert.deepEqual(p.pos,{x:cell.x+1,y:cell.y+1});
  assert.equal(settleFirmNight(doc,world,epoch+SOL_MS+DAY_MS),null);
  assert.equal(doc.runs.length,1);
  const q=doc.character=start();
  sync(q,0);sync(q,DAY_MS);
  assert.equal(settleFirmNight(doc,world,epoch+DAY_MS),null);
  assert.equal(q.ethics,90);
});

test('discover a physical entrance once before taking its shortcut, including chambers',()=>{
  const p=start();
  const visit=zone=>act(p,{type:'set_zone',zone},epoch,{enforceTravel:true});
  assert.throws(()=>visit('judges_chambers'),/entrance/);
  assert.deepEqual(p.visited,['apartment']);
  for(const zone of ['hallway','lobby','street','district_court','judges_chambers','apartment','judges_chambers'])visit(zone);
  assert.equal(p.visited.length,6);
  assert.deepEqual(normalizeSave(p).visited,p.visited);
  assert.throws(()=>visit('newsroom'),/entrance/);
  const old=normalizeSave({schemaVersion:9,zone:'tailor',fishing:{rod:true},missed:[{reviewed:true}]});
  assert.deepEqual(old.visited.sort(),['depot','law_library','tailor']);
});

test('shared wardrobe, hoverboard and rod persist. Reeling needs timing after the bite',()=>{
  const p=start();p.zone='depot';p.gold=2499;
  assert.throws(()=>act(p,{type:'buy_board'}),/2,500/);
  p.gold=2695;
  for(const type of ['buy_board','buy_board','buy_rod'])act(p,{type});
  act(p,{type:'apprenticeship_buy_cosmetic',id:'watch-gold'});
  assert.equal(p.gold,0);
  const q=normalizeSave(p);
  assert.ok(q.board&&q.riding&&q.fishing.rod&&q.apprenticeship.cosmetics.includes('watch-gold'));
  q.outfits=[{suit:'#765432'}];
  for(const zone of ['depot','apartment']){
    q.zone=zone;
    assert.equal(act(q,{type:'wear_suit',index:0}).cost,0);
    assert.equal(q.suit,'#765432');
  }
  q.zone='street';
  assert.equal(act(q,{type:'ride_board',ride:false}).riding,false);
  assert.ok(reelState(5000,[0],false).snapped);
  assert.ok(reelState(5000,[0,1440,2300],false).landed);
  assert.ok(reelState(12000,[],false).escaped);
  assert.ok(reelState(4600,[],true).landed);
});

test('only seated attorneys answer, the turn rotates and a disconnect passes it on',()=>{
  const room=createRoom();
  const send=(cid,t,args={})=>onMessage(room,cid,JSON.stringify({v:1,t,seq:1,...args}),epoch+10);
  for(const [cid,x] of [['a',2],['b',6],['c',2]]){
    onConnect(room,{cid,pid:cid,name:'Attorney '+cid},epoch);
    send(cid,'join',{zone:'law_school',x,y:7});
  }
  send('a','student',{x:2,y:6});
  send('b','student',{x:6,y:6});
  send('c','student',{x:2,y:6});
  const a=room.conns.get('a'),b=room.conns.get('b');
  assert.equal(room.conns.get('c').student,undefined);
  send('b','chat',{text:'Ship by carrier'});
  send('c','chat',{text:'Ship by carrier'});
  assert.equal(a.student.index,0);
  send('a','chat',{text:'Ship by carrier'});
  assert.equal(b.student.index,1);
  assert.equal(a.student.until,0);
  onLeave(room,'b','left',epoch+40);
  assert.equal(a.student.index,2);
  onProgress(room,a.pid,{late:true,run:{ended:false}});
  assert.equal(a.student,undefined);
  assert.equal(a.zone,'apartment');
  assert.equal(assignedDesk(6),'B3');
  assert.equal(new Set(Array.from({length:10},(_,i)=>assignedDesk(i+1))).size,10);
});

test('every clean question pays once across files, both sides, both rules and practice',()=>{
  for(const file of DEPOSITION_FILE_IDS)for(const jurisdiction of DEPOSITION_JURISDICTIONS)for(const mode of ['defend','take']){
    const p=start();p.zone='conference_room';
    for(let replay=0;replay<2;replay++){
      const before=p.gold;
      assert.equal(act(p,{type:'deposition_start',file,jurisdiction,mode}).paid,!replay);
      let count=0;
      while(!p.deposition.done){
        assert.ok(count++<40);
        stage(p,'ready');
        const s=p.deposition,q=currentQuestion(s);
        const isClean=o=>!flawKey(o,jurisdiction,s);
        const choice=mode==='defend'?{type:'deposition_answer',choice:flawKey(q,jurisdiction,s)||'none'}
          :{type:'deposition_ask',option:(q.options.find(o=>o.marks&&isClean(o))||q.options.find(isClean)).index};
        Object.assign(choice,{run:s.run,revision:s.revision});
        const r=act(p,choice);
        assert.equal(r.earned,100);
        assert.equal(callFeedback(r)[0],'correct');
        assert.throws(()=>act(p,choice),/already been recorded/);
      }
      assert.equal(p.gold-before,100*count);
      if(file==='demo'&&mode==='defend')assert.equal(p.gold-before,900);
    }
  }
});

test('break, save and resume preserve seven seconds, introduction and pending objection',()=>{
  let p=start();p.zone='conference_room';
  act(p,{type:'deposition_start',mode:'defend'});
  stage(p,'ready');
  assert.deepEqual(exhibitsIntroduced(p.deposition),[]);
  act(p,{type:'deposition_answer',choice:'none'});
  stage(p,'ready');
  assert.deepEqual(exhibitsIntroduced(p.deposition).map(e=>e.id),['ex2']);
  stage(p,'pause',epoch+13000);
  stage(p,'pause',epoch+19000);
  p=normalizeSave(p);
  assert.throws(()=>act(p,{type:'deposition_answer',choice:'none'}),/off the record/);
  stage(p,'resume',epoch+60000);
  stage(p,'ready',epoch+62000);
  assert.equal(p.deposition.deadline,epoch+67000);
  const timeout=act(p,{type:'deposition_answer',choice:'none'},epoch+67001);
  assert.equal(timeout.call,'timeout');assert.equal(timeout.earned,0);
  assert.equal(p.gold,100);
  act(p,{type:'deposition_start',mode:'take'});
  const q=currentQuestion(p.deposition).options.find(o=>o.flaw);
  const result=act(p,{type:'deposition_ask',option:q.index});
  assert.equal(callFeedback(result)[0],'error');
  const pending={...p.deposition.pending};
  stage(p,'pause');
  stage(p,'resume');
  assert.deepEqual(p.deposition.pending,pending);
  assert.equal(act(p,{type:'deposition_resolve',how:'withdraw'}).earned,0);
});

test('instant feedback and review identify missed, unnecessary and wrong objections',()=>{
  const p=start();p.zone='conference_room';
  act(p,{type:'deposition_start',mode:'defend'});
  let wrong=false;
  while(!p.deposition.done){
    const s=p.deposition,key=flawKey(currentQuestion(s),s.jurisdiction,s);
    const choice=!key?'form':!wrong?(key==='form'?'privilege':'form'):'none';
    if(key)wrong=true;
    const result=act(p,{type:'deposition_answer',choice});
    assert.equal(result.earned,0);
    assert.equal(callFeedback(result)[0],'error');
  }
  const groups=reviewGroups({entries:p.depositionLedger});
  for(const kind of ['Missed','Unnecessary objection','Wrong ground'])assert.ok(groups.some(g=>g.title.startsWith(kind)),kind);
  assert.ok(groups.flatMap(g=>g.items).every(i=>i.heading&&i.expected&&i.why));
});

test('all 37 locations, station approach squares and physical exits remain reachable',()=>{
  const destinations=new Set(['apartment']);
  for(const from of destinations)for(const id in ZONES)if(connectedRooms(from,id))destinations.add(id);
  assert.equal(destinations.size,37);
  assert.deepEqual([...destinations].sort(),Object.keys(ZONES).sort());
  const key=(x,y)=>x+','+y;
  for(const [id,zone] of Object.entries(ZONES)){
    const blocked=new Set(zone.npcs.filter(n=>!n.wander).map(n=>key(n.x,n.y)));
    const seen=new Set([key(zone.spawn.x,zone.spawn.y)]);
    for(const tile of seen){
      const [x,y]=tile.split(',').map(Number);
      for(const [u,v] of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
        if(!blocked.has(key(u,v))&&walkable(id,u,v))seen.add(key(u,v));
      }
    }
    for(const p of [...zone.props,...zone.portals]){
      const spot=p.to?p:p.interact?.standAt;
      if(spot)assert.ok(seen.has(key(spot.x,spot.y)),id+' → '+(p.to||p.interact.action));
    }
  }
  assert.equal(ZONES.street.portals.find(p=>p.to==='law_library').label,'Law Library');
});

test('a mounted player travels six tiles per second only on the avenue',()=>{
  const player={zone:'street',pathAt:epoch,pathFrom:[1,6],path:Array.from({length:9},(_,i)=>[2+i,6])};
  const position=()=>expectedPosition(player,epoch+1000).x;
  assert.equal(position(),5);
  player.riding=true;
  assert.equal(position(),7);
  player.zone='lobby';
  assert.equal(position(),5);
});

test('the judge terminal prepares a local, reviewable issue handoff',()=>{
  const brief=judgeBrief(['Q-7','District Court','Contracts','Quiet','Copper','What changed?','Proof']);
  assert.match(brief,/joelakaufmann-lgtm\/lawscape/);
  assert.match(brief,/existing request/);
  assert.match(brief,/Q-7 for District Court/);
  assert.match(brief,/approval before submitting/);
  assert.match(brief,/What will players learn\? — Proof/);
});
