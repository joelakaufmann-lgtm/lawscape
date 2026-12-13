// Run against an isolated local Wrangler --persist-to directory. This buys
// one unique work permanently, so it must never use a shared test firm.
import assert from 'node:assert/strict';
import { PAINTINGS } from '../js/data/paintings.js';
import { ALL_MAIL_SCENARIOS, practiceInbox } from '../js/data/mail.js';

const base = new URL(process.env.LAWSCAPE_PAINTING_TEST_URL);
assert.ok(base.protocol === 'http:' && ['localhost','127.0.0.1'].includes(base.hostname));
const run = Date.now().toString(36);
const sockets = [];
const endpoint = (path, email) => new URL(path + '?dev_email=' + encodeURIComponent(email), base);
async function connect(email) {
  const url = endpoint('/ws', email);
  url.protocol = 'ws:';
  const ws = new WebSocket(url);
  sockets.push(ws);
  const messages = [];
  ws.onmessage = event => messages.push(JSON.parse(event.data));
  async function next(type) {
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      const i = messages.findIndex(m => m.t === type);
      if (i >= 0) return messages.splice(i,1)[0];
      await new Promise(resolve => setTimeout(resolve, 15));
    }
    throw new Error('Missing ' + type + ' · ' + JSON.stringify(messages.filter(m => m.t === 'error')));
  }
  const snapshot = await next('snapshot');
  const send = (t, fields) => ws.send(JSON.stringify({ v:1, seq:1, t, ...fields }));
  return { snapshot, send, next };
}

async function buyer(index) {
  const email = 'tudor-' + run + '-' + index + '@example.com';
  let seq = 0;
  const post = async envelope => {
    const response = await fetch(endpoint('/api/account/act', email), {
      method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(envelope),
    });
    const reply = await response.json();
    assert.equal(response.status, 200, JSON.stringify(reply).slice(0,140));
    return reply;
  };
  const envelope = action => ({ clientId: run, seq: ++seq, action });
  async function act(action) {
    const reply = await post(envelope(action));
    assert.ok(reply.ok, reply.message);
    return reply.state;
  }
  let state = await act({type:'create_character',name:'Collector ' + index});
  const visit = zone => act({type:'set_zone',zone});
  for (const zone of ['hallway','lobby','street','depot']) await visit(zone);
  const denied = await post(envelope({type:'buy_upgrade',id:PAINTINGS[0].id}));
  assert.equal(denied.ok,false);
  assert.equal(denied.state.gold,0);
  while (state.gold < 450) {
    const scenario = practiceInbox(state,ALL_MAIL_SCENARIOS).unread[0];
    state = await act({type:'answer_scenario',scenarioId:scenario.id,choiceIndex:scenario.choices.findIndex(c=>c.grade==='correct')});
  }
  const connection = await connect(email);
  connection.send('join',{zone:'depot',x:4,y:5});
  return { email, gold:state.gold, post, envelope, act, visit, ...connection };
}

try {
  const players = await Promise.all([buyer(1),buyer(2)]);
  const { id } = PAINTINGS.find(work => !players[0].snapshot.soldPaintings.includes(work.id));
  const orders = players.map(p=>p.envelope({ type:'buy_upgrade',id }));
  const replies = await Promise.all(players.map((p,i)=>p.post(orders[i])));
  assert.equal(replies.filter(r=>r.ok).length,1, JSON.stringify(replies.map(r=>r.message)));
  for (const [i,p] of players.entries()) {
    const reply = replies[i];
    assert.deepEqual(await p.next('painting_sold'),{v:1,t:'painting_sold',id});
    assert.equal(reply.state.gold,p.gold-(reply.ok?200:0));
    assert.equal(reply.state.upgrades.includes(id),reply.ok);
    assert.deepEqual(reply.state.paintingSlots,[null,reply.ok?id:null,null]);
    assert.deepEqual(await p.post(orders[i]),reply);
    const saved = await (await fetch(endpoint('/api/account/state',p.email))).json();
    assert.equal(saved.state.gold,reply.state.gold);
    if (!reply.ok) assert.match(reply.message,/Sold out/);
  }
  const host = players[replies.findIndex(r=>r.ok)], guest = players.find(p=>p!==host);
  console.log('Concurrent purchase and retry passed for ' + id + '. Only the winner spent 200 gold.');
  const unit = host.snapshot.you.unit;
  assert.ok(unit, 'Use a fresh test directory with a free numbered apartment');
  await host.visit('apartment');
  await guest.visit('hallway');
  host.send('zone',{zone:'apartment',inst:unit,x:4,y:7});
  guest.send('zone',{zone:'hallway',inst:Math.ceil(unit/2),x:5,y:2});
  guest.send('ring',{unit});
  const bell = await host.next('ring');
  host.send('admit',{pid:bell.pid,ok:true});
  const admitted = await guest.next('admitted');
  assert.deepEqual(admitted.home.paintingSlots,[null,id,null]);
  assert.ok(!admitted.home.upgrades.includes(id));
  await guest.act({type:'set_zone',zone:'apartment',guest:true});
  guest.send('zone',{zone:'apartment',inst:unit,x:4,y:7});
  const denied = await guest.post({...guest.envelope({type:'arrange_paintings',slots:[null,null,null]}),world:{atHome:true}});
  assert.equal(denied.ok,false);
  assert.match(denied.message,/own apartment/);
  await host.act({type:'arrange_paintings',slots:[null,null,id]});
  assert.deepEqual((await guest.next('home')).home.paintingSlots,[null,null,id]);
  await host.act({type:'arrange_paintings',slots:[null,null,null]});
  assert.deepEqual((await guest.next('home')).home.paintingSlots,[null,null,null]);
  const reconnect = await connect(guest.email);
  assert.ok(reconnect.snapshot.soldPaintings.includes(id));
  await guest.visit('depot');
  const again = await guest.post(guest.envelope({type:'buy_upgrade',id}));
  assert.match(again.message,/Sold out/);
  assert.equal(again.state.gold,guest.gold);
  console.log('Guest permissions, live rearrangements, storage exclusivity and reconnect passed.');
} finally {
  sockets.forEach(ws=>ws.close());
}
