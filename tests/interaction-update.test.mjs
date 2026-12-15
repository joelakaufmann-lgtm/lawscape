import test from 'node:test';
import assert from 'node:assert/strict';
import { freshState, normalizeSave } from '../js/state.js';
import { applyAction } from '../js/actions.js';
import { currentQuestion } from '../js/deposition.js';
import { callReview } from '../js/ui/table.js';
import { createDelivery } from '../js/ui/inbox.js';
import { ZONES } from '../js/world/zones.js';
import { walkable } from '../server/movement.mjs';
import { presenceOf } from '../server/account-logic.mjs';
import { JUSTICE_SKILLS } from '../server/justice-bank.mjs';
import { handleFirmJustice } from '../server/justice.mjs';
import { JUSTICE_QUESTIONS } from '../js/data/justice-questions.js';
import { newRoom, applyRoomMessage } from '../js/online/room.js';
import { beginVisit, texture, prepareTextures } from '../js/engine/habitat.js';

const act = (player, action) => applyAction(player, action, {now:1800000000000});
const playerAt = zone => Object.assign(freshState(), {zone});

test('privileged meeting requires a deliberate entry and charges only on crossing the door', () => {
  const p = playerAt('attorneys_lobby');
  p.ethics = 110;
  const door = {type:'set_zone', zone:'prosecutor'};
  assert.throws(() => act(p, door), /Confirm/);
  assert.throws(() => act(p, {...door, enterMeeting:'true'}), /Confirm/);
  assert.equal(p.zone, 'attorneys_lobby');
  assert.equal(p.ethics, 110);
  assert.ok(!p.visited.includes('prosecutor'));
  const enter = {...door, enterMeeting:true};
  assert.equal(act(p, enter).result.meetingLoss, 50);
  assert.equal(p.ethics, 60);
  const restored = normalizeSave(p);
  act(restored, enter);
  act(restored, door);
  assert.equal(restored.ethics, 60);
  assert.equal(restored.incidents.length, 1);
  act(restored, {type:'set_zone', zone:'attorneys_lobby'});
  act(restored, enter);
  assert.equal(restored.ethics, 10);
  assert.equal(restored.incidents.length, 2);
  act(restored, {type:'set_zone', zone:'attorneys_lobby'});
  const last = act(restored, enter);
  assert.ok(last.ended && last.result.disbarred);
  assert.equal(last.result.meetingLoss, 10);
  assert.equal(restored.ethics, 0);
});

test('BarMail observes 30 and 60 second intervals, pause, empty queue and reload', () => {
  const db = new Map();
  const storage = {getItem:k=>db.get(k), setItem:(k,v)=>db.set(k,v)};
  const items = ['a','b','c'].map(id => ({id}));
  let mail = createDelivery(() => 0, storage);
  let now = 0;
  const tick = () => mail.tick('run', now, () => items, () => 'mail '+now);
  const advance = ms => {
    const sent = [];
    for (const until = now + ms; now < until;) {
      now += 500;
      const item = tick();
      if (item) sent.push(item.id);
    }
    return sent;
  };
  assert.equal(tick().id, 'a');
  assert.equal(mail.get('run','a').read, false);
  mail.read('run','a');
  assert.deepEqual(advance(20000), []);
  mail.pause();
  now += 600000;
  assert.equal(tick(), undefined);
  mail = createDelivery(() => 1, storage);
  assert.equal(mail.get('run','a').read, true);
  assert.equal(tick(), undefined);
  assert.deepEqual(advance(9500), []);
  assert.deepEqual(advance(500), ['b']);
  assert.deepEqual(advance(59500), []);
  assert.deepEqual(advance(500), ['c']);
  assert.deepEqual(advance(65000), []);
  assert.equal(mail.get('another-run','c'), undefined);
  assert.equal(mail.get('run','c').read, false);
  mail.reset('run', [items[1]]);
  assert.equal(tick().id, 'b');
  assert.equal(mail.get('run','a').read, true);
});

function start(mode='defend', jurisdiction='california') {
  const p = playerAt('conference_room');
  act(p, {type:'deposition_start',file:'goodman',mode,jurisdiction});
  return p;
}
function review(p, action) {
  const s = p.deposition;
  const question = currentQuestion(s);
  const {result} = act(p, action);
  return Object.fromEntries(callReview(result, question, s, action.option));
}
const pass = {type:'deposition_answer',choice:'none'};

test('exhibit feedback and timeout use the scoring ground for each rule set', () => {
  for (const [jurisdiction,label] of [['california','Vague or ambiguous'],['federal','Form']]) {
    const p = start('defend', jurisdiction);
    for (let i=0;i<4;i++) act(p, pass);
    const fifth = review(p, {...pass,choice:'foundation'});
    assert.equal(fifth['Your call'], 'Lacks foundation');
    assert.equal(fifth['Correct call'], 'No objection');
    assert.match(fifth.Why, /marked/);
    const sixth = review(p, {...pass,choice:'timeout'});
    assert.equal(sixth['Your call'], 'Time expired');
    assert.equal(sixth['Correct call'], label);
    assert.match(sixth.Why, /How far is the corner/);
  }
});

test('taking testimony gives a concrete alternative without advancing the topic', () => {
  const p = start('take');
  const answer = review(p, {type:'deposition_ask',option:2});
  assert.equal(answer['Correct call'], 'Compound');
  assert.match(answer.Why, /Where were you/);
  const result = review(p, {type:'deposition_resolve',how:'withdraw'});
  assert.equal(result['Correct call'], 'Withdraw and rephrase');
  assert.match(result.Why, /Where were you/);
  assert.equal(p.deposition.turn, 0);
});

test('spectators see the parties until Off the record, even across a reload', () => {
  const p = start();
  for (let i=0;i<10;i++) act(p, pass);
  const character = normalizeSave(p);
  assert.ok(character.deposition.done && character.deposition.awaitingExit);
  assert.equal(presenceOf({character}).table.id, 'goodman');
  const transcript = structuredClone(character.deposition.transcript);
  act(character, {type:'deposition_stage',op:'leave'});
  assert.equal(presenceOf({character}).table, null);
  assert.deepEqual(character.deposition.transcript, transcript);
  assert.equal(character.depositionLedger.length, 10);
});

test('the hat rack and objection cabinet are reachable, and cleared sidewalks are walkable', () => {
  for (const [zone,action] of [['tailor','hat_rack'],['conference_room','review_objections']]) {
    const obj = ZONES[zone].props.find(o => o.interact?.action === action);
    const {x,y} = obj.interact.standAt;
    assert.ok(walkable(zone,x,y));
    assert.ok(!walkable(zone,obj.x,obj.y));
  }
  for (const [x,y] of [[0,6],[1,11],[0,13],[1,18]]) assert.ok(walkable('street',x,y));
});

test('three hats charge once, swap headwear and survive a remote appearance refresh', () => {
  const p = playerAt('tailor');
  p.gold = 185;
  for (const [id,balance] of [['hat-cap',145],['hat-fedora',80],['hat-sun',0]]) {
    const buy = {type:'apprenticeship_buy_cosmetic',id};
    act(p,buy);
    assert.throws(() => act(p,buy), /already own/);
    assert.equal(p.gold,balance);
    assert.deepEqual(presenceOf({character:normalizeSave(p)}).look.equipped.filter(i=>i.startsWith('hat-')), [id]);
  }
  assert.throws(() => act(p,{type:'apprenticeship_buy_cosmetic',id:'hat-wizard'}), /Unknown/);
});

const visitor = {atCourt:async()=>'courtroom'};
const endpoint = {share:'firm',justiceId:'scj-106',requestId:'test_request_1234'};
const sender = 'actor@example.com';
test('all 66 starter questions use the named skill and the same live provider as typed questions', async () => {
  const sent = [], env = {JUSTICES_API_KEY:'local-fixture'};
  let calls=0, releases=0;
  const room = {
    reserveJustice:async()=>({ok:true,remaining:9}),
    finishJustice:async()=>{releases++;},
    publishJustice:async (who,data)=>{assert.equal(who,sender);sent.push(data);},
  };
  for (const [justiceId,groups] of Object.entries(JUSTICE_QUESTIONS)) {
    for (const question of Object.values(groups).flat()) {
      const body = {...endpoint,justiceId,question,requestId:'test_request_'+sent.length};
      const response = await handleFirmJustice(env, sender, body, visitor, room, async (_,params)=>{
        calls++;
        assert.ok(params.system.includes(JUSTICE_SKILLS[justiceId].name));
        assert.equal(JSON.parse(params.messages[0].content).question,question);
        const passageId=params.output_config.format.schema.properties.passageId.enum[1];
        return {stop_reason:'end_turn',content:[{type:'text',text:JSON.stringify({
          mode:'record',passageId,text:'I would start with the evidence.',references:[],research:'',
        })}]};
      });
      assert.equal(response.status, 200);
      const pair = sent.at(-1);
      assert.equal(pair.question,question);
      assert.equal(pair.text,response.body.text);
      assert.ok(pair.source.url.startsWith('https://'));
      assert.ok(!JSON.stringify(pair).includes(sender));
    }
  }
  assert.deepEqual([sent.length,calls,releases],[66,66,66]);
  for (const extra of [{share:undefined},{suggestion:0},{name:'Other player'},{question:undefined},{justiceId:'unknown'}]) {
    const response = await handleFirmJustice(env,sender,{...endpoint,question:'Any guidance?',...extra},visitor,room);
    assert.equal(response.status,400);
  }
  assert.equal((await handleFirmJustice({},sender,{...endpoint,question:'Any guidance?'},visitor,room)).status,503);
  assert.equal(sent.length,66);
});

test('an unsupported answer, an exhausted allowance or a lost seat never posts an exchange', async () => {
  let calls = 0, releases = 0, published = 0;
  const room = {
    reserveJustice:async()=>({ok:true,remaining:9}),
    finishJustice:async()=>{releases++;},
    publishJustice:async()=>{published++;},
  };
  const body = {...endpoint, question:'An unrelated fictional scenario?'};
  const ask = () => handleFirmJustice({JUSTICES_API_KEY:'local-fixture'},sender,body,visitor,room,
    async()=>{calls++;return {stop_reason:'refusal'};});
  assert.equal((await ask()).body.mode,'unsupported');
  assert.equal(releases,1);
  for (const code of ['quota','duplicate','closed']) {
    room.reserveJustice = async()=>({ok:false,code});
    assert.equal((await ask()).body.code,code);
  }
  assert.equal(calls,1);
  assert.equal(published,0);
});

test('a full length firm exchange arrives intact once and stays out of room snapshots', () => {
  const room = newRoom();
  const exchange = {t:'justice',pid:'other',seq:1,requestId:'firm-request-1',justiceId:'scj-106',question:'Q'.repeat(500),text:'A'.repeat(900)};
  const [effect] = applyRoomMessage(room,exchange);
  assert.equal(effect.type,'justice');
  assert.deepEqual(effect.exchange,exchange);
  assert.equal(applyRoomMessage(room,exchange)[0].type,'duplicate');
  assert.deepEqual(applyRoomMessage(room,{...exchange,seq:2,text:'a'.repeat(901)}),[]);
  assert.ok(!JSON.stringify(room).includes(exchange.question));
  assert.ok(!JSON.stringify(room).includes(exchange.text));
});

test('handing over the calendar changes the same question from lacks foundation to clean', () => {
  const p = start('take');
  const ask = option => ({type:'deposition_ask',option});
  for (let i=0;i<3;i++) act(p,ask(0));
  assert.equal(currentQuestion(p.deposition).topic,'The calendar');
  const early = review(structuredClone(p),ask(1));
  assert.equal(early['Correct call'],'Lacks foundation');
  assert.match(early.Why,/Try asking.*Exhibit 1/);
  assert.equal(review(p,ask(0))['Correct call'],'Exhibit marked');
  const marked = review(p,ask(1));
  assert.equal(marked['Correct call'],'Clean question');
  assert.match(marked.Why,/handed the marked exhibit/);
});

test('room texture loading is shared and stable during a visit, with recovery on a later visit', async () => {
  const old = globalThis.Image, images = [];
  globalThis.Image = class {
    constructor() { images.push(this); }
  };
  try {
    const files = ['test-conference'];
    const loading = prepareTextures(files);
    const hover = prepareTextures(files);
    assert.equal(images.length,1);
    images[0].onerror();
    await Promise.all([loading,hover]);
    beginVisit(files);
    assert.equal(texture(files[0]),null);
    await prepareTextures(files);
    assert.equal(images.length,1);
    const retry = prepareTextures(files,undefined,true);
    assert.equal(images.length,2);
    // Simulate a transition timeout before decode finishes.
    beginVisit(files);
    images[1].naturalWidth=800;
    await images[1].onload();
    await retry;
    assert.equal(texture(files[0]),null);
    beginVisit(files);
    assert.equal(texture(files[0]),images[1]);
  } finally {
    beginVisit([]);
    if (old === undefined) delete globalThis.Image;
    else globalThis.Image=old;
  }
});
