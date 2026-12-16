import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, normalizeSave } from '../js/state.js';
import { applyAction } from '../js/actions.js';
import { chatWrits, sealPhrase, verifyWrit } from '../js/writs.js';
import { CAMPUS } from '../js/data/campus.js';
import { appearanceLook } from '../js/data/appearance.js';
import { allowsLQEntry } from '../js/data/legalquants.js';
import { ZONES } from '../js/world/zones.js';
import { freshDoc, loadDoc, applyAccountAction, createMemoryLedger, presenceOf, boardRowOf } from '../server/account-logic.mjs';
import { createRoom, onConnect, onMessage, onProgress } from '../server/room-logic.mjs';
import { expectedPosition, walkable } from '../server/movement.mjs';

const now = 1_800_000_000_000;
const act = (p, action, writ) => applyAction(p, action, { now, enforceTravel:true, writ }).result;
const grant = (p, writ) => act(p, {type:'redeem_writ',runId:p.runId}, writ);
const jump = (p, zone, options) => act(p, {type:'set_zone', teleport:true, zone, ...options});

test('chat recognizes whole phrases in conversation, once per reward per line', async () => {
  const first = await sealPhrase('one test case'), alias = await sealPhrase('one test kase');
  const second = await sealPhrase('another case');
  const fixtures = new Map([[first, 5000], [alias, 5000], [second, 'teleport']]);
  const scan = text => chatWrits(text, proof => fixtures.get(proof));
  assert.deepEqual(await scan('Did you try “ONE   test case”? One test kase. And another case!'), [
    { proof: first, standalone: false }, { proof: second, standalone: false },
  ]);
  assert.deepEqual(await scan('One test case and one test case.'), [{ proof: first, standalone: false }]);
  assert.deepEqual(await scan('OneTestCase'), [{ proof: first, standalone: true }]);
  assert.deepEqual(await scan('Another case!'), [{ proof: second, standalone: true }]);
  for (const line of ['Just chatting', 'none test case', 'one test cases', 'another large case', '👋']) {
    assert.deepEqual(await scan(line), []);
  }
});

test('phrases ignore case and spaces, and invalid proofs cannot name their own reward', async () => {
  // Keep working phrases and proofs out of the public test fixtures.
  const proof = await sealPhrase('  Test   Case ');
  assert.equal(proof, await sealPhrase('TESTcase'));
  for (const bad of [null, 42, ['x'], 'broom', proof, proof.repeat(2)]) {
    assert.equal(await verifyWrit(bad), null);
  }
  const p = freshState(), before = structuredClone(p);
  assert.throws(() => act(p, {type:'redeem_writ', runId:p.runId, proof, writ:50000, gold:50000, id:'broom'}), /denied/);
  assert.deepEqual(p, before);
  for (const id of ['hat-wizard','broom']) {
    assert.throws(() => act(p, {type:'apprenticeship_buy_cosmetic',id}), /Unknown/);
    assert.throws(() => act(p, {type:'apprenticeship_equip',id,worn:true}), /own/);
  }
  assert.deepEqual(p, before);
});

test('each gold award is once per save, without changing study results, Ethics or the Moneybags audit', () => {
  const p = Object.assign(freshState(), {gold:35, ethics:19, correctDone:7, streak:3, billableStudyMs:10900,
    casesDone:11, packCorrect:{nv:7}, moneybagsStolen:true, moneybagsPurchases:2});
  const before = structuredClone(p);
  for (const amount of [5000,50000]) assert.deepEqual(grant(p,amount), {gold:amount});
  assert.deepEqual(p, {...before,gold:55035,claimedGoldWrits:[5000,50000]});
  const saved = normalizeSave({...p, gold:0});
  for (const amount of [5000,50000]) assert.deepEqual(grant(saved,amount), {alreadyClaimed:amount});
  assert.equal(saved.gold,0);
  p.runStatus='ended';
  for (const writ of [5000,'hat-wizard','broom','teleport']) assert.throws(() => grant(p,writ), /ended/);
});

test('legacy saves and new characters have fresh claims and a late request cannot spend them', () => {
  const p = normalizeSave({gold:17});
  assert.deepEqual(p.claimedGoldWrits,[]);
  assert.deepEqual(normalizeSave({claimedGoldWrits:[5000,5000,1,'50000']}).claimedGoldWrits,[5000]);
  const prior = p.runId;
  grant(p,5000);
  act(p,{type:'create_character',name:'New attorney'});
  assert.throws(() => act(p,{type:'redeem_writ',runId:prior},5000),/different save/);
  assert.deepEqual(p.claimedGoldWrits,[]);
  assert.deepEqual(grant(p,5000),{gold:5000});
  assert.equal(p.gold,5000);
});

test('online claims survive retries, new tabs, reloads and ledger eviction, then reset for a new attorney', () => {
  const email = 'clerk@example.com';
  let doc = freshDoc(email,now), ledger = createMemoryLedger();
  doc.character = freshState();
  const before = boardRowOf(doc);
  const post = (seq, writ, clientId='tab') => applyAccountAction(doc, {clientId,seq,
    action:{type:'redeem_writ', runId:doc.character.runId, claimedGoldWrits:[], writ:50000, gold:50000}},
    now, Math.random, undefined, ledger, null, null, writ).body;
  assert.equal(post(1).ok,false);
  assert.deepEqual(post(2,5000).result,{gold:5000});
  assert.deepEqual(post(2,5000).result,{gold:5000});
  assert.equal(doc.character.gold,5000);
  assert.deepEqual(post(3,5000).result,{alreadyClaimed:5000});
  assert.deepEqual(post(1,50000,'other').result,{gold:50000});
  assert.deepEqual(boardRowOf(doc),before);
  doc = loadDoc(JSON.parse(JSON.stringify(doc)), email, now);
  ledger = createMemoryLedger();
  assert.deepEqual(post(1,5000,'fresh').result,{alreadyClaimed:5000});
  assert.deepEqual(post(2,50000,'fresh').result,{alreadyClaimed:50000});
  assert.equal(doc.character.gold,55000);
  doc.character.runStatus='ended';
  assert.equal(applyAccountAction(doc,{clientId:'fresh',seq:3,action:{type:'create_character',name:'New attorney'}},
    now,Math.random,undefined,ledger).body.ok,true);
  assert.deepEqual(post(4,50000,'fresh').result,{gold:50000});
  assert.equal(doc.character.gold,50000);
});

test('hidden gear equips once, shares existing slots, and can be stowed and re-equipped', () => {
  const p = freshState();
  p.zone='apartment';
  p.apprenticeship.cosmetics=['hat-cap','board-california','watch-gold'];
  p.apprenticeship.equipped=[...p.apprenticeship.cosmetics];
  for (const item of ['hat-wizard','broom','hat-wizard','broom']) grant(p,item);
  const saved=normalizeSave(p);
  assert.deepEqual(saved.apprenticeship.cosmetics,['hat-cap','board-california','watch-gold','hat-wizard','broom']);
  assert.deepEqual(saved.apprenticeship.equipped,['watch-gold','hat-wizard','broom']);
  const look=appearanceLook(saved,saved.apprenticeship.equipped);
  assert.equal(look.hat,'wizard');
  assert.ok(look.broom && saved.riding && !look.sunsetBoard);
  assert.equal(saved.gold,0);
  saved.zone='street';
  const mount = ride => act(saved,{type:'ride_board',ride});
  mount(false);
  assert.equal(normalizeSave(saved).riding,false);
  mount(true);
  const actor = { ...presenceOf({character:saved}), pathFrom:[0,0], pathAt:now, path:Array.from({length:20},(_,i)=>[i+1,0]) };
  const rate = () => expectedPosition(actor,now+1000).x;
  assert.equal(rate(),16);
  actor.zone='office';
  assert.equal(rate(),4);
  actor.zone='street';
  act(saved,{type:'apprenticeship_equip',id:'board-california',worn:true});
  Object.assign(actor,presenceOf({character:saved}));
  assert.equal(rate(),6);
  grant(saved,'broom');
  saved.fishing.cast={};
  assert.equal(presenceOf({character:saved}).riding,false);
  act(saved,{type:'apprenticeship_equip',id:'broom',worn:false});
  assert.equal(saved.riding,false);
});

test('teleport reaches every travel card without impairment charges or blanket visit credit', () => {
  const p=Object.assign(freshState(),{zone:'apartment',visited:['apartment'],slowUntil:now+5000});
  assert.throws(()=>jump(p,'depot'),/unavailable/);
  grant(p,'teleport');
  assert.deepEqual(p.visited,['apartment']);
  assert.equal(normalizeSave(p).teleport,true);
  assert.equal(normalizeSave({teleport:'yes'}).teleport,false);
  assert.throws(()=>jump(p,'__proto__'),/Unknown/);
  assert.throws(()=>jump(p,'apartment',{guest:true}),/unavailable/);
  assert.throws(()=>jump(p,'apartment',{mansion:true}),/unavailable/);
  assert.equal(allowsLQEntry('street','lq_lab',{preview:false,teleport:true}),false);
  for (const id of Object.keys(CAMPUS)) {
    if(id==='prosecutor')assert.throws(()=>jump(p,id),/Confirm/);
    assert.equal(jump(p,id,{enterMeeting:id==='prosecutor'}).ethicsLost,0);
    assert.equal(p.zone,id);
    const {x,y}=ZONES[id].spawn;
    assert.ok(walkable(id,x,y),id);
  }
  assert.equal(p.ethics,50,'the meeting penalty applies to teleportation');
  assert.equal(p.drunkPenaltyFor,0);
  assert.ok(act(p,{type:'set_zone',zone:'office'}).ethicsLost>0);
  act(p,{type:'create_character',name:'New attorney'});
  assert.equal(p.teleport,false);
  assert.deepEqual(p.apprenticeship.cosmetics,[]);
});

test('the room follows account-approved travel and still checks apartment invitations', () => {
  const p=Object.assign(freshState(),{name:'Alex',zone:'street',visited:['street']});
  const room=createRoom(), presence=()=>presenceOf({character:p});
  onConnect(room,{cid:'a',pid:'a',...presence()},now);
  const send = (t,zone,inst=0) => onMessage(room,'a',{v:1,t,seq:1,zone,inst,...ZONES[zone].spawn},now);
  send('join','street');
  assert.equal(send('zone','lq_lab').unicast[0].msg.code,'locked');
  grant(p,'teleport');
  onProgress(room,'a',presence());
  assert.equal(send('zone','lq_lab').unicast[0].msg.code,'locked');
  jump(p,'lq_lab');
  onProgress(room,'a',presence());
  send('zone','lq_lab');
  assert.equal(room.conns.get('a').zone,'lq_lab');
  jump(p,'apartment');
  onProgress(room,'a',presence());
  assert.equal(send('zone','apartment',2).unicast[0].msg.code,'locked');
  send('zone','apartment',1);
  assert.equal(room.conns.get('a').zone,'apartment');
});
