import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyAction } from '../js/actions.js';
import { freshState,normalizeSave } from '../js/state.js';
import { elapsedDay,timeAt,MINUTE_MS,clockText,advanceDay,newDay,SOL_MS } from '../js/day.js';
import { ALL_MAIL_SCENARIOS,practiceInbox } from '../js/data/mail.js';
import { ZONES } from '../js/world/zones.js';
import { JUSTICE_ERAS,JUSTICE_SCHEDULE } from '../js/data/justice-schedule.js';
import { findPath } from '../js/engine/pathfind.js';
import { walkable } from '../server/movement.mjs';
import { FLOORS_WIDGET,EAST_LOTS } from '../js/world/east.js';
import { marketPrices } from '../js/world/prices.js';
import { applyAccountAction,createMemoryLedger,freshDoc } from '../server/account-logic.mjs';

const run=(p,a,now=100000,rng=()=>0)=>applyAction(p,a,{now,rng}).result;
const checkpoint=(p,elapsed,type='day_checkpoint')=>({type,day:p.clock.day,runId:p.runId,elapsed});

test('a local minute uses a full Martian minute and midnight is on the same sol',()=>{
  for(let i=1;i<1440;i++){
    assert.equal(timeAt(i*MINUTE_MS),360+i);
    assert.equal(timeAt(i*MINUTE_MS-1),359+i);
  }
  const d=newDay();
  for(const [ms,minute,text] of [[61649,360,'6:00 AM'],[61650,361,'6:01 AM'],[SOL_MS/4,720,'12:00 PM'],
    [SOL_MS/2,1080,'6:00 PM'],[3*SOL_MS/4,1440,'12:00 AM'],[SOL_MS*5/6,1560,'2:00 AM'],[SOL_MS-1,1799,'5:59 AM']]){
    assert.equal(advanceDay(d,ms,ms,false),ms);
    assert.equal(d.minute,minute);assert.equal(timeAt(ms),minute);
    assert.equal(clockText(minute),text);assert.ok(d.remainder<MINUTE_MS);assert.equal(elapsedDay(d),ms);
  }
});
test('voluntary sleep heals when eligible and natural dawn preserves the current activity',()=>{
  const p=freshState();run(p,{type:'create_character',name:'Nova'});
  assert.equal(p.zone,'apartment');assert.deepEqual(p.pos,ZONES.apartment.spawn);
  p.ethics=60;
  assert.ok(run(p,checkpoint(p,SOL_MS-1,'sleep')).healed>0);
  assert.equal(run(p,checkpoint(p,0,'sleep')).healed,0);
  const sleep=checkpoint(p,SOL_MS,'sleep');
  assert.equal(run(p,sleep).transition,true);
  assert.equal(run(p,sleep).stale,true);
  assert.deepEqual([p.clock.day,p.clock.minute,p.clock.remainder,p.incidents.length],[4,360,0,0]);
  p.ethics=6;p.gold=207;p.zone='courtroom';p.pos={x:10,y:17};
  assert.throws(()=>run(p,checkpoint(p,1,'sleep')));
  const dawn=applyAction(p,checkpoint(p,SOL_MS),{now:151000,rng:()=>assert.fail('no penalty roll')});
  assert.equal(dawn.ended,false);
  assert.deepEqual([p.clock.day,p.zone,p.pos,p.ethics,p.gold,p.incidents.length],[5,'courtroom',{x:10,y:17},6,207,0]);
});
test('accelerated saves retain local time and meal progress without missed-night notices',()=>{
  const oldMinute=1109250/1440;
  const p=normalizeSave({...freshState(),schemaVersion:10,clock:{day:3,minute:1504,remainder:oldMinute/2},
    cafeAt:oldMinute*4000,nightNotice:{goldLoss:20},checkedDawn:123});
  assert.ok(Math.abs(p.clock.remainder-MINUTE_MS/2)<.001);
  assert.ok(Math.abs(p.cafeAt-MINUTE_MS*4000)<.001);
  assert.equal(p.nightNotice,undefined);
  assert.deepEqual(normalizeSave(p).clock,p.clock);
});
test('two online tabs cannot double charge or add time, even after a lost acknowledgement',()=>{
  const doc=freshDoc(),ledger=createMemoryLedger();
  const post=(clientId,seq,action,now)=>applyAccountAction(doc,{clientId,seq,action},now,()=>0,()=> 'online-day',ledger);
  post('A',1,{type:'create_character'},1000);
  // Resume just before dawn, with two clients posting the same elapsed times.
  const initial=SOL_MS-15000;
  advanceDay(doc.character.clock,initial,1000,false);
  for(let n=1;n<=3;n++){
    const action=checkpoint(doc.character,initial+n*5000);
    const now=1000+n*5000;
    const first=post('A',n+1,action,now);
    assert.equal(first.status,200);
    assert.deepEqual(post('A',n+1,action,now+1).body,first.body);
    post('B',n,action,now+2);
    if(n<3)assert.equal(elapsedDay(doc.character.clock),initial+n*5000);
  }
  assert.equal(doc.character.clock.day,2);assert.equal(doc.character.ethics,100);
  post('A',5,checkpoint(doc.character,SOL_MS),17000);
  assert.ok(elapsedDay(doc.character.clock)<=1000);
});
test('schema 8 keeps purchased watch, research, missed list and custom appearance without extra receipts',()=>{
  const old={...freshState(),schemaVersion:8,zone:'law_library',upgrades:['subscription','wardrobe_rack','mattress'],missed:[{id:'old',choiceIndex:1,at:12}]};
  old.apprenticeship.cosmetics=['watch-gold','outfit-tuxedo'];
  delete old.clock;delete old.outfits;
  const p=normalizeSave(old);
  assert.deepEqual(p.clock,newDay());assert.ok(p.legacySuit);assert.equal(p.outfits.length,0);
  assert.deepEqual(p.apprenticeship.cosmetics,old.apprenticeship.cosmetics);assert.deepEqual(p.upgrades,old.upgrades);
  run(p,{type:'review_miss',id:'old'});
  assert.equal(normalizeSave(p).missed[0].reviewed,true);assert.equal(p.casesDone,0);assert.equal(p.gold,0);
});
test('only paid tailor combinations enter the wardrobe and saved looks are reusable at home',()=>{
  const p=normalizeSave({...freshState(),schemaVersion:8,zone:'tailor'});
  const buy=outfit=>run(p,{type:'buy_outfit',outfit}).cost;
  const burgundy={...p.legacySuit,outfit:'skirt',suitColor:'#6e2436'};
  const green={...burgundy,suitColor:'#3f5d4b',outfit:'trousers'};
  assert.throws(()=>buy(burgundy));
  assert.deepEqual(p.outfits,[]);
  p.gold=200;
  assert.equal(buy(burgundy),100);
  assert.equal(buy(burgundy),0);
  assert.equal(buy(green),100);
  assert.equal(buy(burgundy),0);
  assert.deepEqual(p.outfits,[burgundy,green]);
  const saved=normalizeSave(p);saved.zone='apartment';
  run(saved,{type:'wear_suit',index:1});
  assert.equal(saved.suitColor,green.suitColor);
  assert.throws(()=>run(saved,{type:'wear_suit',index:2}));
  run(saved,{type:'legacy_suit'});
  assert.equal(saved.suitColor,p.legacySuit.suitColor);
  assert.equal(saved.gold,0);
  assert.deepEqual(saved.outfits,[burgundy,green]);
});
test('opening pay buys a watch and a rod, and overlapping accessories replace only their slot',()=>{
  const p=freshState();
  for(const [i,bonus] of [40,30,20,0].entries()){
    const s=practiceInbox(p,ALL_MAIL_SCENARIOS).unread[0];
    const r=run(p,{type:'answer_scenario',scenarioId:s.id,choiceIndex:s.choices.findIndex(c=>c.grade==='correct')});
    assert.equal(r.openingBonus,bonus);
    if(i===2)assert.equal(p.gold,217);
  }
  p.zone='tailor';p.gold=217;run(p,{type:'apprenticeship_buy_cosmetic',id:'watch-gold'});
  p.zone='depot';run(p,{type:'buy_rod'});run(p,{type:'buy_rod'});assert.equal(p.gold,22);
  p.gold=500;
  p.zone='tailor';
  for(const id of ['hat-cap','hat-sun','aviators','wraps'])run(p,{type:'apprenticeship_buy_cosmetic',id});
  assert.deepEqual(p.apprenticeship.equipped,['watch-gold','hat-sun','wraps']);
});
test('a miss keeps the opening bonus, practice does not pay or erase the open item',()=>{
  const p=freshState();
  function reply(grade){
    const s=practiceInbox(p,ALL_MAIL_SCENARIOS).unread[0];
    return run(p,{type:'answer_scenario',scenarioId:s.id,choiceIndex:s.choices.findIndex(c=>grade===(c.grade==='correct'))});
  }
  reply(false);p.zone='law_library';run(p,{type:'review_miss',id:p.missed[0].id});
  assert.equal(p.gold,0);assert.equal(p.missed.length,1);
  p.zone='office';assert.equal(reply(true).openingBonus,40);
});
test('fishing validates gear and bite time, records sizes, never pays and resolves once',()=>{
  const p=freshState();p.zone='street';assert.throws(()=>run(p,{type:'cast'}));
  p.fishing.rod=true;
  const early=run(p,{type:'cast'});assert.equal(run(p,{type:'reel',id:early.id},100001).early,true);
  for(const [rand,kind] of [[0,'jaw'],[.2,'glass'],[.9,'mud']]){
    const c=run(p,{type:'cast',assist:true});assert.equal(c.windowMs,4200);
    const a={type:'reel',id:c.id};
    assert.ok(run(p,a,100000+c.bite).hooked);
    const r=run(p,{type:'land_fish',id:c.id,toggles:[]},104000+c.bite,()=>rand);
    assert.equal(r.kind,kind);assert.equal(r.best,true);
    assert.throws(()=>run(p,a));assert.equal(normalizeSave(p).fishing.best[kind],r.size);
  }
  assert.equal(p.gold,0);
});
test('private files stay separate, authorized scheduling is safe, serious quotes resolve once across venues',()=>{
  const p=freshState();p.zone='defender';run(p,{type:'take_file'});
  p.zone='jail';run(p,{type:'interview',subject:'client',question:1});
  p.zone='courtroom';assert.equal(run(p,{type:'press_statement',role:'defense',quote:'admission'}).loss,45);
  p.zone='district_court';assert.equal(run(p,{type:'press_statement',role:'defense',quote:'guilt'}).loss,0);
  p.zone='newsroom';assert.equal(run(p,{type:'press_statement',role:'defense',quote:'decline'}).quote,'admission');
  p.zone='prosecutor';run(p,{type:'take_file'});p.zone='jail';
  assert.throws(()=>run(p,{type:'interview',subject:'client',question:1}));
  run(p,{type:'interview',subject:'witness',question:0});
  p.zone='newsroom';run(p,{type:'press_statement',role:'prosecution',quote:'schedule'});
  assert.equal(p.ethics,55);assert.equal(p.incidents.length,1);
  assert.deepEqual(p.mineral.interviews,{'defense-client':2,'prosecution-witness':1});
});
test('the full east path, all lift landings, stations, and exits are connected on the server grid',()=>{
  const street=ZONES.street;
  assert.equal(street.w,131);assert.equal(street.portals.length,19);
  for(const [x,id] of EAST_LOTS){
    const portal=street.portals.find(p=>p.to===id);assert.deepEqual([portal.x,portal.y],[x,5]);
    assert.deepEqual(ZONES[id].portals[0].dest,{x,y:6});
  }
  const path=findPath((x,y)=>walkable('street',x,y),street.w,street.h,4,6,116,5);
  assert.ok(path.length>64&&path.length<=128);
  for(const z of Object.values(ZONES).filter(z=>FLOORS_WIDGET.includes(z.id)||EAST_LOTS.some(l=>l[1]===z.id)||['prosecutor','defender','judges_chambers'].includes(z.id))){
    const walk=(x,y)=>walkable(z.id,x,y);
    assert.ok(walk(z.spawn.x,z.spawn.y),z.id);
    for(const point of [...z.portals,...z.props.map(p=>p.interact?.standAt).filter(Boolean)]){
      assert.ok(findPath(walk,z.w,z.h,z.spawn.x,z.spawn.y,point.x,point.y),z.id+' '+JSON.stringify(point));
      if(point.dest)assert.ok(walkable(point.to,point.dest.x,point.dest.y),point.to);
    }
    if(FLOORS_WIDGET.includes(z.id)){assert.equal(z.npcs.length,({widget_sales:3,widget_exec:2})[z.id]||0);assert.ok(z.props.some(p=>p.interact?.action==='widget_lift'));}
  }
  assert.notDeepEqual(marketPrices(0),marketPrices(4));
  assert.ok(walkable('depot',1,2)&&walkable('street',13,15)&&walkable('street',14,15));
});
test('the production terminal and judge design station share Chambers with separate approaches',()=>{
  const stations=ZONES.judges_chambers.props.filter(p=>p.type==='terminal').map(p=>p.interact);
  const schedule=stations.find(i=>i.action==='production_schedule');
  assert.equal(schedule.label,'Production Schedule');
  assert.notDeepEqual(schedule.standAt,stations.find(i=>i.action==='create_judge').standAt);
  const names=JUSTICE_SCHEDULE.map(j=>j.name);
  assert.equal(names.length,116);
  assert.equal(new Set(names).size,116);
  assert.deepEqual([names[0],names.at(-1)],['John Jay','Ketanji Brown Jackson']);
  assert.equal(JUSTICE_SCHEDULE.filter(j=>j.role?.includes('Chief Justice')).length,17);
  assert.equal(JUSTICE_SCHEDULE.flatMap(j=>j.cases).length,177);
  for(const justice of JUSTICE_SCHEDULE){
    assert.ok(JUSTICE_ERAS[justice.era] && justice.years && justice.cases.length,justice.name);
    assert.ok(justice.cases.every(title=>/\(\d{4}\)$/.test(title)),justice.name);
  }
});

test('both counsel offices use the same doorway and the defense file belongs inside the office',()=>{
  const entry=z=>z.props.find(p=>p.type==='entry');
  const def=ZONES.defenders_lobby,da=ZONES.attorneys_lobby;
  assert.equal(entry(def).plate,'Public Defender');
  assert.equal(entry(da).plate,'District Attorney');
  const positions=z=>[entry(z),z.portals.find(p=>p.station)].map(p=>[p.x,p.y]);
  assert.deepEqual(positions(def),positions(da));
  assert.ok(!def.props.some(p=>p.type.includes('desk')||p.type==='worktop'||p.interact?.action==='case_file'));
  assert.ok(!ZONES.defender.props.some(p=>p.type==='clipping'));
  const file=ZONES.defender.props.find(p=>p.interact?.action==='case_file');
  assert.equal(file.type,'executivedesk');
  assert.ok(file.defense);
  assert.equal(ZONES.defender.portals[0].to,def.id);
  assert.deepEqual(ZONES.defender.portals[0].dest,ZONES.prosecutor.portals[0].dest);
});

test('pressing the DA’s clerk costs 75 Ethics without taking a case or credit for an interview',()=>{
  const clerk=ZONES.prosecutor.npcs.find(n=>n.talk==='da_clerk');
  assert.equal(clerk.line,'I really shouldn’t tell you about this case.');
  assert.ok(!ZONES.defender.npcs.some(n=>n.talk===clerk.talk));
  const p=freshState(),insist={type:'insist_clerk',loss:0};
  p.zone='defender';run(p,{type:'take_file'});
  assert.throws(()=>run(p,insist),/correct location/);
  assert.equal(p.ethics,100);
  const file=structuredClone(p.mineral);
  p.zone='prosecutor';
  assert.equal(run(p,insist).loss,75);
  assert.equal(p.ethics,25);
  assert.deepEqual(p.mineral,file);
  assert.deepEqual(normalizeSave(p).incidents,[{day:1,zone:'prosecutor',kind:'Pressed the DA’s clerk for confidential case details',loss:75}]);
  const end=applyAction(p,insist,{now:110000});
  assert.equal(end.ended,true);assert.equal(end.result.loss,25);
  assert.equal(p.ethics,0);
  assert.throws(()=>run(p,insist),/ended/);
});

test('Redacre can be bought for exactly 10,000 gold and old saves start without a deed',()=>{
  const p=freshState();delete p.redacreDay;
  assert.equal(normalizeSave(p).redacreDay,null);
  const plot=ZONES.street.props.find(p=>p.interact?.action==='redacre');
  const {x,y}=plot.interact.standAt;
  assert.ok(findPath((x,y)=>walkable('street',x,y),ZONES.street.w,ZONES.street.h,116,5,x,y));
  p.zone='street';p.gold=10000;p.clock.day=4;
  assert.deepEqual(run(p,{type:'buy_redacre'}),{cost:10000,day:4});
  const reloaded=normalizeSave(p);
  assert.equal(reloaded.gold,0);assert.equal(reloaded.redacreDay,4);
  assert.equal(freshState().redacreDay,null);
});
