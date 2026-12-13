import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { applyAction } from '../js/actions.js';
import { freshState, normalizeSave, homePaintings, setHomeView } from '../js/state.js';
import { PAINTINGS, hangPainting, painting } from '../js/data/paintings.js';
import { bonuses, findUpgrade, HOME_FURNITURE } from '../js/data/upgrades.js';
import { CAMPUS } from '../js/data/campus.js';
import { applyRoomMessage, newRoom } from '../js/online/room.js';
import { applyAccountAction, freshDoc, createMemoryLedger, homeOf } from '../server/account-logic.mjs';
import { installPaintings, claimPainting, soldPaintings, purchasePainting } from '../server/paintings.mjs';

const ids = PAINTINGS.map(work => work.id);
const [a,b,c,d] = ids;
const empty = [null,null,null];
const player = () => ({...freshState(), zone:'depot', gold:4000});
const buy = (p,id) => applyAction(p,{type:'buy_upgrade',id},{now:100});
const hang = (p,slots,ctx={}) => applyAction(p,{type:'arrange_paintings',slots},{now:200,...ctx});

test('twenty distinct local works use the reviewed catalog and leave shared Tudor walls alone', () => {
  assert.equal(new Set(ids).size,20);
  assert.equal(PAINTINGS.length,20);
  assert.equal(new Set(PAINTINGS.map(work => work.slug)).size,20);
  const credits = readFileSync('assets/mars/paintings/credits.md','utf8');
  for (const work of PAINTINGS) {
    assert.equal(findUpgrade(work.id),work);
    assert.equal(work.cost,200);
    assert.ok(credits.includes('['+work.name+']'));
    assert.ok(!HOME_FURNITURE.includes(work));
    const file = readFileSync('assets/mars/paintings/'+work.slug+'.webp');
    assert.equal(file.toString('ascii',8,12),'WEBP');
  }
  assert.equal(CAMPUS.apartment[4],'tudor-fallback1');
  assert.equal(CAMPUS.lobby[4],'tudor1');
  assert.equal(CAMPUS.hallway[4],'tudor1');
  assert.deepEqual(bonuses(ids),bonuses([]));
});

test('Depot delivery fills the center, left and right before free storage and rearrangement', () => {
  const p = player();
  assert.deepEqual(p.paintingSlots,empty);
  for (const [id, expected] of [[a,[null,a,null]],[b,[b,a,null]],[c,[b,a,c]],[d,[b,a,c]]]) {
    assert.equal(buy(p,id).result.cost,200);
    assert.deepEqual(p.paintingSlots,expected);
  }
  assert.equal(p.gold,3200);
  for (const id of ids.slice(4)) buy(p,id);
  assert.equal(p.gold,0);
  assert.deepEqual(p.paintingSlots,[b,a,c]);
  assert.deepEqual(p.upgrades,ids);
  assert.throws(()=>hang(p,empty),/own apartment/);
  p.zone='apartment';
  hang(p,hangPainting(p.paintingSlots,d,1));
  assert.deepEqual(p.paintingSlots,[b,d,c]);
  hang(p,hangPainting(p.paintingSlots,b,2));
  assert.deepEqual(p.paintingSlots,[c,d,b]);
  hang(p,hangPainting(p.paintingSlots,null,1));
  assert.deepEqual(normalizeSave(p).paintingSlots,[c,null,b]);
  assert.deepEqual(p.upgrades,ids);
  assert.equal(p.gold,0);
  applyAction(p,{type:'create_character'},{now:500});
  assert.deepEqual(p.upgrades,[]);
  assert.deepEqual(p.paintingSlots,empty);
});

test('sale rules cover location, gold, duplicates, pending replies and the Moneybags audit', () => {
  const p = player();
  p.zone='office';
  assert.throws(()=>buy(p,a),/Shipping Depot/);
  p.zone='depot';
  assert.throws(()=>buy(p,'painting_missing'),/Unknown/);
  p.gold=199;
  assert.throws(()=>buy(p,a),/200 gold/);
  assert.equal(p.gold,199);
  p.gold=600;
  p.apprenticeship.attempts.push({runId:p.runId,status:'pending',replyAt:500});
  assert.throws(()=>buy(p,a),/partner/);
  assert.deepEqual(p.upgrades,[]);
  p.apprenticeship.attempts=[];
  p.moneybagsStolen=true;
  buy(p,a);
  assert.throws(()=>buy(p,a),/already own/);
  assert.equal(p.gold,400);
  assert.equal(p.moneybagsPurchases,1);
  buy(p,b);
  assert.equal(buy(p,c).result.audit,true);
  assert.equal(p.runStatus,'ended');
  assert.throws(()=>buy(p,d),/ended/);
});

test('malformed saves keep valid positions and old upgrades, actions reject bad walls intact', () => {
  const legacy = normalizeSave({upgrades:['artwork']});
  assert.deepEqual(legacy.upgrades,['snack_fridge']);
  assert.deepEqual(legacy.paintingSlots,empty);
  const p = normalizeSave({zone:'apartment',upgrades:[a,b,'coffee'],paintingSlots:[a,a,b,c]});
  assert.deepEqual(p.paintingSlots,[a,null,b]);
  assert.deepEqual(normalizeSave({...p,paintingSlots:[c,'coffee',b]}).paintingSlots,[null,null,b]);
  for (const slots of [null,{},[],[a],[a,a,null],[a,null,b,c],[b,c,null],['coffee',a,b],[a,false,b],['unknown',null,null]]) {
    assert.throws(()=>hang(p,slots),/three different/);
    assert.deepEqual(p.paintingSlots,[a,null,b]);
  }
  assert.throws(()=>hang(p,empty,{online:true,world:{guest:true}}),/own apartment/);
  assert.throws(()=>hang(p,empty,{online:true}),/own apartment/);
  hang(p,empty,{online:true,world:{atHome:true}});
  assert.deepEqual(p.paintingSlots,empty);
});

test('visits expose only hung works, live changes and returning home restore the right wall', () => {
  const own = homePaintings();
  const home = homeOf({upgrades:['coffee',a,b,c,d],paintingSlots:[a,null,c]});
  assert.deepEqual(home,{upgrades:['coffee'],pet:null,paintingSlots:[a,null,c]});
  try {
    setHomeView(home);
    assert.deepEqual(homePaintings(),[a,null,c]);
    const room = newRoom();
    applyRoomMessage(room,{t:'snapshot',soldPaintings:[a,b]});
    assert.ok(room.soldPaintings.has(a));
    applyRoomMessage(room,{t:'painting_sold',id:c});
    assert.ok(room.soldPaintings.has(c));
    const [change] = applyRoomMessage(room,{t:'home',unit:2,home:{...home,paintingSlots:[d,null,null]}});
    setHomeView(change.home);
    assert.deepEqual(homePaintings(),[d,null,null]);
  } finally { setHomeView(null); }
  assert.equal(homePaintings(),own);
});

function firm() {
  const db = new DatabaseSync(':memory:');
  const sql = {exec(stmt,...args) {
    const rows = db.prepare(stmt).all(...args);
    return {toArray:()=>rows};
  }};
  installPaintings(sql);
  return {
    claim:(email,id)=>claimPainting(sql,id,email).won,
    stock:()=>soldPaintings(sql),
    restart:()=>installPaintings(sql),
  };
}
function account(email, gold=600) {
  const rows = new Map();
  const ledger = createMemoryLedger();
  const storage = {kv:{
    get:key=>structuredClone(rows.get(key)),
    put:(key,value)=>rows.set(key,structuredClone(value)),
    delete:key=>rows.delete(key),
  },transactionSync:fn=>fn()};
  storage.kv.put('doc',{...freshDoc(email,1),character:{...player(),gold}});
  const order = (id=a,seq=1) => ({email,clientId:'tab',seq,now:1000,id});
  return {
    order, doc:()=>storage.kv.get('doc'), pending:()=>storage.kv.get('pendingPainting'),
    pay:(claim,request=order())=>purchasePainting(storage,ledger,request,claim),
  };
}

test('only one online account pays, repeated envelopes cannot reserve other works or charge twice', async () => {
  const {claim,stock,restart} = firm();
  const poor=account('short',199);
  assert.equal((await poor.pay(claim)).body.ok,false);
  assert.deepEqual(stock(),[]);
  const first=account('one'),second=account('two');
  const [win,lose] = await Promise.all([first.pay(claim),second.pay(claim)]);
  assert.equal(win.body.ok,true);
  assert.match(lose.body.message,/Sold out/);
  assert.deepEqual(first.doc().character.paintingSlots,[null,a,null]);
  assert.deepEqual(second.doc().character.upgrades,[]);
  assert.equal(second.doc().character.gold,600);
  restart();
  assert.deepEqual((await first.pay(claim,first.order(b,1))).body,win.body);
  assert.deepEqual((await second.pay(claim)).body,lose.body);
  assert.equal(first.doc().character.gold,400);
  assert.deepEqual(stock(),[a]);
  assert.throws(()=>claim('one','painting_unknown'),/Invalid/);
  const doc=second.doc();
  const forged = applyAccountAction(doc,{clientId:'other',seq:1,paintingId:b,action:{type:'buy_upgrade',id:b,paintingId:b}},2000);
  assert.equal(forged.body.ok,false);
  assert.equal(doc.character.gold,600);
});

test('a lost firm reply is recoverable by the buyer only and online paintings survive a new attorney in storage', async () => {
  const {claim,stock} = firm();
  const buyer=account('buyer'),rival=account('rival');
  await assert.rejects(buyer.pay((owner,id)=>{
    assert.ok(buyer.pending());
    assert.ok(claim(owner,id));
    throw new Error('lost reply');
  }), /lost reply/);
  assert.equal(buyer.doc().character.gold,600);
  assert.equal((await rival.pay(claim)).body.ok,false);
  assert.equal((await buyer.pay(claim,buyer.pending())).body.ok,true);
  assert.equal(buyer.pending(),undefined);
  assert.deepEqual(stock(),[a]);
  const doc=buyer.doc();
  assert.equal(doc.character.gold,400);
  doc.character.upgrades.push('mattress');
  doc.character.runStatus='ended';
  const made=applyAccountAction(doc,{clientId:'new',seq:1,action:{type:'create_character',upgrades:[b]}},3000);
  assert.equal(made.body.ok,true);
  assert.deepEqual(doc.character.upgrades,[a]);
  assert.deepEqual(doc.character.paintingSlots,empty);
  assert.equal(doc.character.gold,0);
  assert.equal(doc.character.upgrades.filter(painting).length,1);
});
