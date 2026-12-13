import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { RECORDING_PARTS, recordingPartAt } from '../js/audio/argument.js';
import { counselLook } from '../js/entities/advocates.js';
import { ARGUMENT_CHAPTERS, SUBMISSION_START, ARGUMENT_CUES, ARGUMENT_SECONDS, ARGUMENT_SPEAKERS, argumentCueAt, argumentTime } from '../js/data/argument.js';
import { COURT_PLAQUES } from '../js/data/court.js';
import { ZONES } from '../js/world/zones.js';
import { audiencePath, followRoute, stageCounsel } from '../js/world/argument-gallery.js';
import { Actor } from '../js/entities/actor.js';
import { GALLERY_SEATS, HEARING_MS, PROCESSION_MS } from '../js/data/gallery.js';
import { PROTOCOL_VERSION as v, LIMITS } from '../js/online/protocol.js';
import { applyRoomMessage, newRoom } from '../js/online/room.js';
import { createRoom, onConnect, onMessage, onLeave, snapshotFor, sweepIdle } from '../server/room-logic.mjs';
import { walkable } from '../server/movement.mjs';
import { seatFacingAt } from '../js/world/zones.js';

test('only the Great Hall information desk offers the hearing and retains the visitor guide', () => {
  const desks = Object.values(ZONES).flatMap(zone =>
    (zone.props || []).filter(prop => prop.interact?.action === 'court_information'));
  assert.deepEqual(desks, [ZONES.great_hall.props.find(prop => prop.type === 'clerkcounter')]);
  assert.equal(desks[0].text, COURT_PLAQUES.lines.text);
  assert.equal(ZONES.courtroom.props.find(prop => prop.type === 'lectern').interact.action, 'court_plaque');
});

test('the full argument follows all 742 turns and ten laughter cues in the printed record', () => {
  assert.equal(ARGUMENT_SECONDS,9543.049);
  assert.equal(argumentTime(ARGUMENT_SECONDS),'2:39:03');
  assert.equal(argumentTime(3599.8),'59:59');
  assert.equal(argumentTime(3600),'1:00:00');
  assert.equal(ARGUMENT_CUES.length,3468);
  assert.equal(ARGUMENT_CUES.filter(c=>c.speaker==='room').length,10);
  const spoken=ARGUMENT_CUES.filter(c=>c.speaker!=='room');
  const transcript=spoken.map(c=>c.text).join(' ');
  assert.equal(createHash('sha256').update(transcript).digest('hex'),
    'e395f4405b6526921a5b16be42236fccf0bc172897dc8bce4da99ad00d6c820c');
  assert.deepEqual([...new Set(spoken.map(c=>c.turn))],Array.from({length:742},(_,i)=>i+1));
  assert.equal(ARGUMENT_CUES[0].source, '4:3–4');
  assert.equal(ARGUMENT_CUES.at(-1).source, '191:21');
  assert.equal(ARGUMENT_CUES.at(-1).text,'The case is submitted.');
  assert.equal(ARGUMENT_CUES.at(-1).end, ARGUMENT_SECONDS);
  let end = 0;
  const order = [];
  for (const cue of ARGUMENT_CUES) {
    assert.ok(end <= cue.start && cue.start < cue.end);
    assert.ok(ARGUMENT_SPEAKERS[cue.speaker]);
    if (cue.speaker !== order.at(-1)) order.push(cue.speaker);
    assert.equal(argumentCueAt(cue.start), cue);
    assert.equal(argumentCueAt(cue.end - 0.001), cue);
    if (cue.start > end) assert.equal(argumentCueAt(end), undefined);
    end = cue.end;
  }
  assert.deepEqual(new Set(order),new Set(Object.keys(ARGUMENT_SPEAKERS)));
  assert.equal(argumentCueAt(ARGUMENT_SECONDS),undefined);
  for(const {start,ready,counsel} of ARGUMENT_CHAPTERS){
    if(start)assert.equal(argumentCueAt(start).speaker,'roberts');
    assert.equal(argumentCueAt(ready).speaker,counsel);
  }
  assert.equal(argumentCueAt(137.5).speaker, 'sauer');
  assert.equal(argumentCueAt(128.62).speaker, 'thomas');
  assert.equal(argumentCueAt(10.8), undefined);
});

test('the local recording matches the aligned MP3 and each counsel portrait is present', async () => {
  const assets = new URL('../assets/mars/learning-resources/', import.meta.url);
  // SHA-256 of the supplied 24-1287.mp3 audio packets, without ID3 or Xing tags.
  const hash=createHash('sha256');
  let bytes=0;
  for(const [i,{start,file}] of RECORDING_PARTS.entries()){
    assert.equal(recordingPartAt(start),i);
    if(i)assert.equal(recordingPartAt(start-.001),i-1);
    assert.equal(start,bytes/8000);
    const part=await readFile(new URL(file,assets));
    assert.ok(part.length<8*1024*1024);
    const frames=part.subarray(237);
    assert.equal(frames.length%192,0);
    hash.update(frames);
    bytes+=frames.length;
  }
  assert.equal(hash.digest('hex'),'fd61c64714f108030302505df547dc5c20f2d6fb2e70c7de973e810f645c9cbc');
  for (const name of ['katyal', 'sauer', 'gutman']) {
    const bytes = await readFile(new URL(name + '.webp', assets));
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
  }
});


test('questions keep the current advocate in place and every handoff uses the aisle in both directions',()=>{
  const ids=['sauer','katyal','gutman'];
  const actors=ids.map(id=>new Actor(0,0,counselLook(id)));
  const poses=t=>actors.map((a,i)=>stageCounsel(a,ids[i],t));
  for(const [i,c] of ARGUMENT_CHAPTERS.entries()){
    const active=ids.indexOf(c.counsel);
    const expected=ids.map((_,k)=>k===active?'lectern':'seated');
    assert.deepEqual(poses(c.ready),expected);
    assert.deepEqual(poses(c.ready+120),expected);
    if(!i)continue;
    const previous=ids.indexOf(ARGUMENT_CHAPTERS[i-1].counsel);
    assert.equal(poses(c.start+1)[previous],'returning');
    assert.ok(actors[previous].walking);
    assert.equal(poses(c.ready-1)[active],'approaching');
    assert.ok(actors[active].walking);
    for(let t=c.start;t<c.ready;t+=.04){
      const roles=poses(t);
      assert.ok(roles.filter(r=>r==='lectern').length<=1);
      for(const [j,a] of actors.entries()){
        if(a.walking && a.tileY!==7)assert.ok(walkable('courtroom',a.tileX,a.tileY));
        for(const b of actors.slice(j+1))assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>.65);
      }
    }
  }
  assert.equal(poses(SUBMISSION_START+.8)[0],'returning');
  assert.deepEqual(poses(ARGUMENT_SECONDS),ids.map(()=>'seated'));
  assert.equal(poses(130)[0],'lectern');
});

test('the procession walks along the open aisle and every viewer sits facing the real bench', () => {
  assert.equal(ZONES.courtroom.props.find(p=>p.type==='scotusbench').seats.length,9);
  assert.equal(GALLERY_SEATS.length,LIMITS.roomCapacity);
  assert.equal(HEARING_MS,PROCESSION_MS+ARGUMENT_SECONDS*1000);
  for(const [index,seat] of GALLERY_SEATS.entries()) {
    assert.equal(seatFacingAt(ZONES.courtroom,seat.x,seat.y),'n');
    const route=audiencePath(index), actor=new Actor(12,20);
    assert.equal(followRoute(actor,route,.4,3.25,true),false);
    assert.ok(actor.walking);
    for(let t=0;t<PROCESSION_MS/1000;t+=.05) {
      const arrived=followRoute(actor,route,t,3.25,true);
      if(arrived)break;
      if(actor.tileX===seat.x && actor.tileY===seat.y)continue;
      assert.ok(walkable('courtroom',actor.tileX,actor.tileY));
    }
    assert.equal(actor.activity,'sitting');
    assert.deepEqual({x:actor.x,y:actor.y},seat);
    assert.equal(actor.walking,false);
    assert.ok(followRoute(actor,route,135,3.25,true));
  }
});

const t0=1_800_000_000_000;
function visitor(room,pid,zone='great_hall',now=t0) {
  onConnect(room,{pid,cid:pid,name:pid},now);
  onMessage(room,pid,{v,t:'join',zone,...ZONES[zone].spawn},now);
  return room.conns.get(pid);
}
function enter(room,pid,time,hearing=false,zone='courtroom'){
  return onMessage(room,pid,{v,t:'zone',zone,...ZONES[zone].spawn,hearing},time);
}

test('the desk starts a shared performance, later arrivals take adjacent seats without restarting',()=>{
  const room=createRoom();
  const first=visitor(room,'first'), late=visitor(room,'late');
  enter(room,'first',t0+5,true);
  const started=t0+5;
  const now=started+PROCESSION_MS+7915000;
  const fx=enter(room,'late',now);
  const notice=fx.broadcast.find(m=>m.msg.t==='hearing').msg;
  assert.deepEqual([first.x,first.y,late.x,late.y],[10,17,9,17]);
  assert.equal(late.activity,'sitting');
  const client=newRoom();
  assert.deepEqual(applyRoomMessage(client,notice,500),[{type:'hearing'}]);
  assert.equal(client.hearing.receivedAt,500);
  assert.equal(client.hearing.startedAt,started);
  assert.equal(argumentCueAt((client.hearing.now-client.hearing.startedAt-PROCESSION_MS)/1000).speaker,'gutman');
  assert.equal(snapshotFor(room,'late',now).hearing.seats.length,2);
  onLeave(room,'first','left',now+1);
  assert.equal(late.hearing.seat,1);
  const next=visitor(room,'next','courtroom',now+5);
  assert.equal(next.hearing.seat,0);
  assert.equal(next.hearing.until,started+HEARING_MS);
  const end=sweepIdle(room,started+HEARING_MS,()=>started+HEARING_MS);
  assert.ok(end.broadcast.some(e=>e.msg.t==='hearing' && e.msg.hearing===null));
  assert.equal(snapshotFor(room,'next',started+HEARING_MS).hearing,null);
  assert.equal(late.activity,null);
  assert.equal(next.hearing,undefined);
});

test('ordinary court visits leave the docket alone and simultaneous starts share one clock',()=>{
  const room=createRoom();
  const present=visitor(room,'present','courtroom');
  const a=visitor(room,'a'),b=visitor(room,'b');
  assert.equal(snapshotFor(room,'present',t0).hearing,null);
  enter(room,'a',t0+3,true);
  enter(room,'b',t0+4,true);
  assert.equal(a.hearing.until,b.hearing.until);
  assert.equal(present.activity,'sitting');
  for(let i=3;i<LIMITS.roomCapacity;i++)visitor(room,'p'+i,'courtroom',t0+8);
  const seats=snapshotFor(room,'a',t0+9).hearing.seats;
  assert.equal(new Set(seats.map(p=>p.seat)).size,LIMITS.roomCapacity);
  for(const {pid} of seats)enter(room,pid,t0+12,false,'great_hall');
  assert.equal(snapshotFor(room,'a',t0+20).hearing,null);
});
