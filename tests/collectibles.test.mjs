import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, normalizeSave } from '../js/state.js';
import { applyAction } from '../js/actions.js';
import { ALL_MAIL_SCENARIOS, practiceInbox } from '../js/data/mail.js';
import { packIdForSourceType } from '../js/data/practice-packs.js';
import { COLLECTIBLES, collectible, goalsFor, hasBoard } from '../js/data/collectibles.js';
import { appearanceLook } from '../js/data/appearance.js';
import { freshDoc, createMemoryLedger, applyAccountAction, presenceOf, homeOf } from '../server/account-logic.mjs';
import { createRoom, onConnect, onProgress, onMessage, snapshotFor } from '../server/room-logic.mjs';
import { newRoom, applyRoomMessage } from '../js/online/room.js';

const now = 1_000_000;
const player = overrides => Object.assign(freshState(), {
  zone:'depot', visited:['street','depot'], name:'Taylor Park', gold:5000, mpreIntro:false,
}, overrides);
const act = (p, action, ctx) => applyAction(p, action, { now, ...ctx }).result;
const wish = (p,id,saved = true) => act(p, {type:'wishlist',id,saved});
const wear = (p,id,worn = true) => act(p, {type:'apprenticeship_equip',id,worn});
const buy = (p,id) => act(p, {type:collectible(id)?.look ? 'apprenticeship_buy_cosmetic' : 'buy_upgrade',id});
const send = (room,cid,t,body) => onMessage(room,cid,{v:1,seq:1,t,...body},now);

test('the twelve Depot goals support a private, persistent wishlist without reserving gold', () => {
  const p = player();
  assert.deepEqual(Object.fromEntries(COLLECTIBLES.map(item=>[item.id,item.price])), {
    'hat-silver-state':0, 'shades-vegas':150, 'boots-texas':0, 'tie-bolo':100, 'case-ny':300,
    'board-california':1500, neon:350, 'pet-suit':500, aquarium:750, butler:3000, degree:1000, mansion:25000,
  });
  for (const item of COLLECTIBLES) wish(p,item.id);
  wish(p,'degree');
  assert.equal(p.wishlist.length,12);
  assert.equal(p.gold,5000);
  wish(p,'degree',false);
  assert.throws(()=>wish(p,'invalid'),/collectible/);
  assert.throws(()=>wish(p,'degree','yes'),/collectible/);
  const saved = normalizeSave({...p, wishlist:[...p.wishlist,'invalid','neon']});
  assert.deepEqual(saved.wishlist,p.wishlist);
  assert.equal(JSON.stringify(presenceOf({character:p})).includes('wishlist'),false);
  buy(saved,'neon');
  assert.throws(()=>buy(saved,'tie-bolo'),/Tailor/);
  saved.zone='tailor';
  buy(saved,'tie-bolo');
  assert.equal(saved.gold,4550);
  assert.deepEqual(saved.wishlist,p.wishlist.filter(id=>id!=='neon' && id!=='tie-bolo'));
  assert.throws(()=>wish(saved,'neon'),/already own/);
  assert.deepEqual(freshState().wishlist,[]);
});

test('scored Mixed practice and state pack answers earn the hat and boots exactly once', () => {
  const p = player({zone:'office',gold:0});
  function reply(pack,correct = true) {
    const q = practiceInbox(p,ALL_MAIL_SCENARIOS).unread.find(q=>packIdForSourceType(q.sourceType)===pack);
    const choiceIndex = q.choices.findIndex(c=>(c.grade==='correct')===correct);
    return act(p,{type:'answer_scenario',scenarioId:q.id,choiceIndex});
  }
  wish(p,'hat-silver-state');
  wish(p,'boots-texas');
  reply('nv',false);
  for (let i=0;i<9;i++) assert.deepEqual(reply('nv').unlocked,[]);
  assert.equal(goalsFor(p,collectible('hat-silver-state'))[0].value,9);
  assert.throws(()=>buy(p,'hat-silver-state'),/Nevada/);
  const before = p.gold;
  const result = reply('nv');
  assert.deepEqual(result.unlocked,['hat-silver-state']);
  assert.equal(p.gold,before+result.earned);
  assert.deepEqual(p.wishlist,['boots-texas']);
  assert.deepEqual(reply('nv').unlocked,[]);
  act(p,{type:'set_practice_pack',id:'tx'});
  for (let i=0;i<9;i++) reply('tx');
  assert.deepEqual(reply('tx').unlocked,['boots-texas']);
  assert.deepEqual(p.apprenticeship.equipped,[]);
  assert.deepEqual(p.wishlist,[]);
});

test('old saves receive already earned gear without spending or granting price-locked pieces', () => {
  const original = player({packCorrect:{sqe:5,nv:10,tx:10,ny:10,ca:10},correctDone:100});
  const p = normalizeSave(original);
  assert.deepEqual(original.apprenticeship.cosmetics,[]);
  assert.deepEqual(p.apprenticeship.cosmetics.sort(),['boots-texas','hat-silver-state','wig-powdered']);
  assert.deepEqual(normalizeSave(p).apprenticeship.cosmetics,p.apprenticeship.cosmetics);
  assert.equal(p.gold,original.gold);
  assert.deepEqual(p.upgrades,[]);
  assert.deepEqual(normalizeSave(player({packCorrect:{nv:'bad',tx:-5}})).apprenticeship.cosmetics,[]);
});

test('the New York case and California board require scored answers and payment at their respective shops', () => {
  const p = player({packCorrect:{ny:9,ca:9}});
  assert.throws(()=>buy(p,'case-ny'),/New York/);
  assert.throws(()=>buy(p,'board-california'),/California/);
  p.packCorrect = {ny:10,ca:10};
  p.zone = 'office';
  assert.throws(()=>buy(p,'case-ny'),/Tailor/);
  assert.throws(()=>buy(p,'neon'),/Shipping Depot/);
  p.zone = 'depot';
  assert.throws(()=>buy(p,'case-ny'),/Tailor/);
  p.zone='tailor';
  p.gold = 300;
  buy(p,'case-ny');
  assert.equal(p.gold,0);
  assert.throws(()=>buy(p,'case-ny'),/already own/);
  assert.throws(()=>buy(p,'board-california'),/Shipping Depot/);
  p.zone='depot';
  assert.throws(()=>buy(p,'board-california'),/1500/);
  p.gold = 1500;
  buy(p,'board-california');
  assert.equal(p.gold,0);
  assert.equal(p.board,false);
  assert.ok(hasBoard(p) && normalizeSave(p).riding);
  p.zone = 'street';
  act(p,{type:'ride_board',ride:false});
  assert.equal(p.riding,false);
  act(p,{type:'ride_board',ride:true});
  wear(p,'board-california',false);
  assert.equal(hasBoard(p),false);
  assert.equal(p.riding,false);
  assert.throws(()=>act(p,{type:'ride_board',ride:true}),/hoverboard/);
});

test('all six pieces can be worn together and covered items yield to the new selection', () => {
  const p = normalizeSave(player({packCorrect:{nv:10,tx:10,ny:10,ca:10}}));
  p.zone='tailor';
  for (const id of ['hat-fedora','aviators','case-oxblood','tie-brass']) act(p,{type:'apprenticeship_buy_cosmetic',id});
  const pieces = COLLECTIBLES.filter(i=>i.look);
  for (const item of pieces){
    p.zone=item.slot==='board'?'depot':'tailor';
    item.price ? buy(p,item.id) : wear(p,item.id);
  }
  p.zone='apartment';
  wear(p,'hat-fedora',false);
  assert.deepEqual(p.apprenticeship.equipped,pieces.map(i=>i.id));
  const look = appearanceLook(p,p.apprenticeship.equipped);
  assert.equal(look.hat,'cowboy');
  assert.equal(look.sunglasses,'vegas');
  assert.equal(look.initials,'TP');
  assert.ok(look.boots && look.bolo && look.sunsetBoard);
  p.zone='tailor';
  act(p,{type:'apprenticeship_buy_cosmetic',id:'outfit-gown'});
  assert.ok(!p.apprenticeship.equipped.includes('boots-texas'));
  assert.ok(!p.apprenticeship.equipped.includes('tie-bolo'));
  wear(p,'boots-texas');
  assert.ok(!p.apprenticeship.equipped.includes('outfit-gown'));
});

test('online purchase retries charge once and remove only the purchased wish', () => {
  const doc = freshDoc('depot@example.com',now);
  doc.character = player({zone:'tailor',wishlist:['shades-vegas','mansion']});
  const ledger = createMemoryLedger();
  const post = () => applyAccountAction(doc,{clientId:'depot',seq:1,action:{
    type:'apprenticeship_buy_cosmetic',id:'shades-vegas',
  }},now,Math.random,undefined,ledger);
  assert.ok(post().body.ok);
  assert.ok(post().body.ok);
  assert.equal(doc.character.gold,4850);
  assert.deepEqual(doc.character.wishlist,['mansion']);
  assert.deepEqual(doc.character.apprenticeship.equipped,['shades-vegas']);
});

test('home deliveries respect their prerequisites and expose only display details to visitors', () => {
  const p = player({correctDone:99,gold:8000});
  assert.throws(()=>buy(p,'degree'),/Correct answers/);
  assert.throws(()=>buy(p,'pet-suit'),/Tailor/);
  p.zone='tailor';
  assert.throws(()=>buy(p,'pet-suit'),/Adopt/);
  assert.throws(()=>act(p,{type:'dress_pet',attire:'wig'}),/outfit/);
  p.zone='depot';
  act(p,{type:'adopt_pet',kind:'cat',name:'Justice'});
  p.correctDone++;
  for (const id of ['degree','neon','aquarium','butler']) buy(p,id);
  assert.throws(()=>buy(p,'pet-suit'),/Tailor/);
  p.zone='tailor';
  buy(p,'pet-suit');
  assert.equal(p.petAttire,'suit');
  act(p,{type:'dress_pet',attire:'wig'});
  p.fishing.best = {glass:37,jaw:50};
  const home = homeOf(normalizeSave(p));
  assert.deepEqual(home.pet,{kind:'cat',name:'Justice',attire:'wig'});
  assert.equal(home.diploma,'Taylor Park');
  assert.deepEqual(home.fish,['glass','jaw']);
  p.zone='depot';
  assert.throws(()=>act(p,{type:'dress_pet',attire:'off'}),/Tailor/);
  p.zone='apartment';
  assert.throws(()=>act(p,{type:'dress_pet',attire:'off'},{world:{guest:true}}),/own wardrobe/);
  act(p,{type:'dress_pet',attire:'off'});
  assert.equal(homeOf(p).pet.attire,undefined);
  p.zone = 'apartment';
  p.ethics = 50;
  const order = {type:'coffee',butler:true};
  assert.throws(()=>act(p,order,{online:true,world:{atHome:false}}),/own butler/);
  assert.equal(act(p,order,{online:true,world:{atHome:true}}).healed,2);
});

test('a second attorney sees live equipment and the same saved look on reconnect, never a stale echo', () => {
  const p = player({zone:'tailor',visited:['tailor'],packCorrect:{ny:10},wishlist:['mansion']});
  const presence = () => presenceOf({character:p});
  const room = createRoom(), client = newRoom();
  onConnect(room,{cid:'host',pid:'a',...presence()},now);
  send(room,'host','join',{zone:'tailor',x:3,y:4});
  onConnect(room,{cid:'guest',pid:'b',name:'Guest'},now);
  const refresh = () => applyRoomMessage(client,snapshotFor(room,'guest',now));
  refresh();
  assert.deepEqual(client.players.a.look.equipped,[]);
  buy(p,'case-ny');
  const fx = onProgress(room,'a',presence());
  for (const {msg} of fx.broadcast) applyRoomMessage(client,msg);
  assert.deepEqual(client.players.a.look.equipped,['case-ny']);
  assert.equal(JSON.stringify(fx).includes('wishlist'),false);
  const stale = send(room,'host','look',{equipped:[]});
  assert.deepEqual(stale.broadcast,[]);
  refresh();
  const {look,name} = client.players.a;
  assert.equal(appearanceLook({...look,name},look.equipped).initials,'TP');
  wear(p,'case-ny',false);
  for (const {msg} of onProgress(room,'a',presence()).broadcast) applyRoomMessage(client,msg);
  assert.deepEqual(client.players.a.look.equipped,[]);
});

test('Redacre requires a deed, keeps the Tudor, and admits guests only by invitation', () => {
  const p = player({gold:35000});
  const entrance = {type:'set_zone',zone:'apartment',mansion:true};
  assert.throws(()=>buy(p,'mansion'),/Own Redacre/);
  p.zone = 'street';
  assert.throws(()=>act(p,entrance),/Redacre/);
  act(p,{type:'buy_redacre'});
  p.zone = 'depot';
  buy(p,'mansion');
  assert.equal(p.gold,0);
  assert.throws(()=>act(p,entrance),/Redacre/);
  p.zone = 'street';
  act(p,entrance,{enforceTravel:true});
  assert.ok(normalizeSave(p).atMansion);
  const switchRoom=villaRoom=>act(p,{type:'set_zone',zone:'apartment',villaRoom},{enforceTravel:true});
  switchRoom('pool');
  assert.ok(normalizeSave(p).poolRoom);
  switchRoom('suite');
  assert.ok(p.atMansion && !p.poolRoom);
  const room = createRoom();
  onConnect(room,{cid:'host',pid:'a',...presenceOf({character:p})},now);
  const home = {zone:'apartment',inst:1,x:4,y:7};
  send(room,'host','join',home);
  onConnect(room,{cid:'guest',pid:'b',name:'Guest'},now);
  send(room,'guest','join',{zone:'hallway',inst:1,x:5,y:2});
  assert.equal(send(room,'guest','zone',home).unicast[0].msg.code,'locked');
  send(room,'guest','ring',{unit:1});
  assert.equal(send(room,'host','admit',{pid:'b',ok:true}).unicast[0].msg.home.atMansion,true);
  send(room,'guest','zone',home);
  assert.equal(room.conns.get('guest').mansion,true);
  send(room,'host','zone',{...home,poolRoom:true});
  assert.equal(room.conns.get('host').poolRoom,true);
  assert.equal(room.conns.get('guest').poolRoom,false);
  const hears=()=>send(room,'host','chat',{text:'Hello'}).unicast.some(m=>m.cid==='guest'&&m.msg.t==='chat');
  assert.equal(hears(),false);
  send(room,'guest','zone',{...home,poolRoom:true});
  assert.equal(hears(),true);
  assert.equal(room.conns.get('guest').poolRoom,true);
  act(p,{type:'set_zone',zone:'street'});
  onProgress(room,'a',presenceOf({character:p}));
  send(room,'host','zone',{zone:'street',x:120,y:5});
  assert.equal(room.conns.get('guest').zone,'hallway');
  act(p,{type:'set_zone',zone:'apartment'});
  assert.equal(p.atMansion,false);
  assert.equal(homeOf(p).atMansion,undefined);
  assert.throws(()=>switchRoom('pool'),/Beach Front Villas/);
  assert.equal(normalizeSave({...p,poolRoom:true}).poolRoom,false);
  assert.ok(p.upgrades.includes('mansion'));
});
