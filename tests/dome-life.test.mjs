import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyAction } from '../js/actions.js';
import { freshState,normalizeSave } from '../js/state.js';
import { elapsedDay,timeAt,MINUTE_MS,clockText,advanceDay,newDay,DAY_MS } from '../js/day.js';
import { ALL_MAIL_SCENARIOS,practiceInbox } from '../js/data/mail.js';
import { ZONES } from '../js/world/zones.js';
import { findPath } from '../js/engine/pathfind.js';
import { walkable } from '../server/movement.mjs';
import { FLOORS_WIDGET,EAST_LOTS } from '../js/world/east.js';
import { marketPrices } from '../js/world/prices.js';
import { applyAccountAction,createMemoryLedger,freshDoc } from '../server/account-logic.mjs';

const run=(p,a,now=100000,rng=()=>0)=>applyAction(p,a,{now,rng}).result;
const checkpoint=(p,elapsed,type='day_checkpoint')=>({type,day:p.clock.day,runId:p.runId,elapsed});

test('active time keeps fractions, formats ten-minute ticks and crosses midnight without changing days',()=>{
  const d=newDay();
  for(const [ms,minute,text] of [[770,360,'6:00 AM'],[771,361,'6:00 AM'],[7703,369,'6:00 AM'],[7704,370,'6:10 AM'],[277313,720,'12:00 PM'],[554625,1080,'6:00 PM'],[831938,1440,'12:00 AM'],[DAY_MS-1,1559,'1:50 AM'],[DAY_MS,1560,'2:00 AM']]){
    assert.equal(advanceDay(d,ms,ms,false),ms);
    assert.equal(d.minute,minute);assert.equal(timeAt(ms),minute);
    assert.equal(clockText(minute),text);assert.equal(d.remainder,ms%MINUTE_MS);assert.equal(elapsedDay(d),ms);
  }
});
test('day one at home, voluntary sleep heals only when eligible, 2 AM always resolves before sleep',()=>{
  const p=freshState();run(p,{type:'create_character',name:'Nova'});
  assert.equal(p.zone,'apartment');assert.deepEqual(p.pos,ZONES.apartment.spawn);
  p.ethics=60;
  const first=run(p,checkpoint(p,DAY_MS-1,'sleep'));assert.ok(first.healed>0);assert.equal(first.loss,0);
  const second=run(p,checkpoint(p,0,'sleep'));assert.equal(second.healed,0);
  p.ethics=100;
  const cutoff=checkpoint(p,DAY_MS,'sleep');
  assert.equal(run(p,cutoff).loss,10);
  assert.equal(run(p,cutoff).stale,true);
  assert.deepEqual([p.clock.day,p.clock.minute,p.clock.remainder,p.ethics,p.incidents.length],[4,360,0,90,1]);
  p.ethics=6;p.zone='street';
  assert.throws(()=>run(p,checkpoint(p,1,'sleep')));
  const late=applyAction(p,checkpoint(p,DAY_MS),{now:151000});
  assert.equal(late.ended,true);assert.deepEqual(p.incidents.at(-1),{kind:'Passed out',zone:'street',day:4,loss:6});
});
test('two online tabs cannot double charge or add time, even after a lost acknowledgement',()=>{
  const doc=freshDoc(),ledger=createMemoryLedger();
  const post=(clientId,seq,action,now)=>applyAccountAction(doc,{clientId,seq,action},now,()=>0,()=> 'online-day',ledger);
  post('A',1,{type:'create_character'},1000);
  for(let n=1;n<=185;n++){
    const action=checkpoint(doc.character,Math.min(DAY_MS,n*5000));
    const now=1000+n*5000;
    const first=post('A',n+1,action,now);
    assert.equal(first.status,200);
    assert.deepEqual(post('A',n+1,action,now+1).body,first.body);
    post('B',n,action,now+2);
    if(n<185)assert.equal(elapsedDay(doc.character.clock),n*5000);
  }
  assert.equal(doc.character.clock.day,2);assert.equal(doc.character.ethics,90);
  post('A',187,checkpoint(doc.character,DAY_MS),927000);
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
  p.gold=217;run(p,{type:'apprenticeship_buy_cosmetic',id:'watch-gold'});
  p.zone='depot';run(p,{type:'buy_rod'});run(p,{type:'buy_rod'});assert.equal(p.gold,22);
  p.gold=500;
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
  for(const z of Object.values(ZONES).filter(z=>FLOORS_WIDGET.includes(z.id)||EAST_LOTS.some(l=>l[1]===z.id)||['prosecutor','defender'].includes(z.id))){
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
