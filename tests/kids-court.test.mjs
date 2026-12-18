import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { newVisit, visitStep, unlockVisit, sealVisit } from '../js/data/kids-court.js';
import { visitPacket } from '../js/data/witness-visit.js';
import { Actor } from '../js/entities/actor.js';
import { trialStage } from '../js/ui/trial-stage.js';
import { ZONES } from '../js/world/zones.js';
import { walkable } from '../server/movement.mjs';

test('the browser module never writes answers to storage, chat or the console', async () => {
  const source = await readFile(new URL('../js/ui/kids-court.js', import.meta.url), 'utf8');
  assert.doesNotMatch(source, /localStorage|sessionStorage|dispatch\(|console\.|\.send\(|remember\(|innerHTML/);
});

test('the player walks to the witness box and the fictional judge takes the bench', () => {
  const zone = ZONES.district_court, player = new Actor(12, 18, { suit: '#124578' }), stage = trialStage();
  const env = { player, zone, npcs: [], me: 'A', remotes: [], view: {}, walkable: (x, y) => walkable(zone.id, x, y) };
  const scene = { session: 'private-kids-1', roles: {}, gallery: [], role: 'witness', judge: { surname: 'Juniper', look: { robotCrew: 'juniper' } },
    state: { zone: zone.id, judge: 'juniper', rev: 0, at: 1000, witness: 'witness', turn: 'da' }, cue: { who: 'quill' },
    cast: { counsel: [{ robotLawClerk: true }, { robotLawClerk: true }], witnesses: [
      { id: 'witness', look: player.look, seat: null, aisle: { x: 19, y: 6 }, from: { x: 12, y: 18 } },
      { id: 'accused', look: {}, seat: { x: 16, y: 9 }, aisle: { x: 16, y: 10 } }] } };
  const render = ms => stage.frame(scene, { ...env, clock: () => 1000 + ms }, .03, { getBoundingClientRect: () => ({ left: 0, top: 300 }) });
  const first = render(50);
  assert.equal(first.player.look, player.look);
  assert.ok(first.player.walking);
  const seated = render(8000);
  assert.equal(stage.witness.look, player.look);
  assert.equal(stage.judge.actor.look.robotCrew, 'juniper');
  assert.equal(seated.player.draw(), undefined);
  assert.equal(seated.npcs.filter(n => n.actor.look === player.look).length, 0);
  assert.deepEqual([player.x, player.y], [12, 18]);
});

test('only an explicit adult confirmation and the matching invitation unlock a packet',async()=>{
  const key='A'.repeat(43),model={tools:['example']};
  const packet=await sealVisit(model,key);
  assert.deepEqual(await unlockVisit(packet,key,true),model);
  assert.equal(await unlockVisit(packet,key,false),null);
  assert.equal(await unlockVisit(packet,'B'.repeat(43),true),null);
  assert.equal(await unlockVisit(visitPacket,key,true),null);
  assert.equal(await unlockVisit(packet,'',true),null);
  const source=await readFile(new URL('../js/ui/kids-court.js',import.meta.url),'utf8');
  assert.doesNotMatch(source,/fetch\(|apiFetch|textarea|mediaDevices|microphone\.start/);
  const worker=await readFile(new URL('../server/worker.mjs',import.meta.url),'utf8');
  assert.doesNotMatch(worker,/api\/kids-court/);
});
test('break preserves the current prompt, a stop is terminal and holds no story or response',()=>{
  for(const op of ['tour','practice']){
    const s=visitStep(newVisit(),op);
    const pause=visitStep(s,'pause');
    assert.equal(visitStep(pause,'tools'),pause);
    assert.deepEqual(visitStep(pause,'resume'),s);
    const stopped=visitStep(pause,'stop');
    assert.deepEqual(stopped,{stage:'stopped'});
    for(const action of ['practice','resume','next','tour'])assert.equal(visitStep(stopped,action),stopped);
  }
});
test('clarification, offline correction and mandatory objection wait never solicit a fact',()=>{
  let s=newVisit();
  for(const op of ['practice','bystander','stand'])s=visitStep(s,op);
  const q={id:'promise'};
  assert.equal(visitStep(s,'spoken',q),s);
  s=visitStep(s,'clarify',q);
  assert.equal(visitStep(s,'clarify',q),s);
  s=visitStep(visitStep(s,'promise',q),'next',q);
  assert.equal(s.at,1);
  const obj={id:'why',ruling:'Wait'};
  for(const op of ['spoken','pass','unknown','next','clarify'])assert.equal(visitStep(s,op,obj),s);
  s=visitStep(s,'wait',obj);
  assert.equal(s.reply,'Wait');
  s=visitStep(s,'next',obj);
  const last={id:'fix'};
  for(const op of ['correct','spoken','next'])s=visitStep(s,op,last);
  assert.equal(s.stage,'done');
  assert.equal(s.history,undefined);
});
