import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMPUS } from '../js/data/campus.js';
import { AMBIENCE, MUSIC_DEVICES, PLAYABLE_TRACKS, SOUND_PROFILES, TRACKS } from '../js/data/soundtrack.js';
import { resolveScene } from '../js/audio/scene.js';
import { MERIDIAN, meridianPulse } from '../js/audio/meridian.js';
import { BOBBY } from '../js/audio/bobby.js';
import { gameVoicesAllowed, setMusicZone, setRecordingActive } from '../js/audio/music.js';
import { normalizePrefs, prefs } from '../js/prefs.js';
import { freshState, normalizeSave, setHomeView, homeSpeakerTrack, state } from '../js/state.js';
import { applyAction } from '../js/actions.js';
import { MANSION, ZONES } from '../js/world/zones.js';
import { PROPS } from '../js/world/props.js';
import { findPath } from '../js/engine/pathfind.js';
import { walkable } from '../server/movement.mjs';
import { freshDoc, applyAccountAction, homeOf, loadDoc } from '../server/account-logic.mjs';

const buy = (p, id) => applyAction(p, {type:'buy_upgrade', id}, {now:1});
const choose = (p, device, track) => applyAction(p, {type:'select_music', device, track}, {now:2});
const headphones = { upgrades:['headphones'], listening:{headphones:'street'} };

test('the woofer pulse follows the kick and settles during fills and breaks',()=>{
  assert.equal(meridianPulse(-.1),0);
  assert.equal(meridianPulse(0),1);
  assert.ok(meridianPulse(1)<.2);
  assert.equal(meridianPulse(2),1);
  for(const step of [62,128,139,158,254])assert.equal(meridianPulse(step),0);
  assert.equal(meridianPulse(256),1);
});

test('only Ray’s room automatically plays Signal Meridian, and the normal device controls take priority', () => {
  const room='lq_regulatory';
  assert.deepEqual(Object.keys(CAMPUS).filter(zone=>resolveScene(zone).music==='meridian'),[room]);
  assert.equal(resolveScene(room,headphones).music,'street');
  const player={...freshState(),zone:room,upgrades:['headphones']};
  choose(player,'headphones','meridian');
  assert.equal(resolveScene('lq_lobby',normalizeSave(player)).music,'meridian');
  assert.equal(resolveScene('courtroom',{...player,phase:'recess'}).music,null);
  choose(player,'headphones','off');
  assert.equal(resolveScene('lq_lobby',player).music,'associates');
  assert.equal(resolveScene(room,player).music,'meridian');
});

test('Bobby’s Packet Run belongs to Shipping Depot and follows the player’s listening choices', () => {
  assert.deepEqual(Object.keys(CAMPUS).filter(zone=>resolveScene(zone).music==='bobby'),['depot']);
  assert.equal(resolveScene('depot',headphones).music,'street');
  const player={...freshState(),zone:'depot',upgrades:['headphones']};
  choose(player,'headphones','bobby');
  assert.equal(resolveScene('office',normalizeSave(player)).music,'bobby');
  assert.equal(resolveScene('district_court',player).music,null);
  choose(player,'headphones','off');
  assert.equal(resolveScene('office',player).music,'office');
  assert.equal(resolveScene('depot',player).music,'bobby');
});

function captureLoop(theme) {
  const events=[], buffers=[];
  const output={}, echo={};
  const ctx={
    sampleRate:44100,
    createBuffer(channels,frames){
      assert.equal(channels,1);
      const data=new Float32Array(frames);
      buffers.push(data);
      return {getChannelData:()=>data};
    },
    createGain(){return {gain:{},connect(dest){assert.ok(dest===output||dest===echo);}};},
    createBufferSource(){
      return {playbackRate:{},connect(level){this.level=level;},start(at){
        events.push({at,buffer:this.buffer.getChannelData(0),rate:this.playbackRate.value,volume:this.level.gain.value});
      }};
    },
  };
  const play=theme.sequencer(ctx,output,echo);
  const eighth=30/theme.bpm;
  for(let i=0;i<256;i++)play(i,i*eighth);
  for(const data of buffers){
    assert.ok(data.every(sample=>Number.isFinite(sample)&&Math.abs(sample)<1));
    assert.ok(data.some(sample=>Math.abs(sample)>.01));
  }
  const voices=buffers.length;
  const loop=events.splice(0);
  theme.sequencer(ctx,output,echo)(256,0);
  assert.equal(buffers.length,voices);
  assert.deepEqual(events,loop.filter(event=>event.at<eighth));
  return {events:loop,eighth};
}

test('Bobby alternates a swung beat with a steady kick and a four-bar rest over 80 seconds', () => {
  const {events,eighth}=captureLoop(BOBBY);
  assert.equal(256*eighth,80);
  const kick=events[0].buffer;
  const kicks=events.filter(event=>event.buffer===kick).map(event=>event.at);
  const bar=8*eighth;
  assert.deepEqual(kicks.filter(at=>at<bar),[0,3.565*eighth,4*eighth]);
  assert.deepEqual(kicks.filter(at=>at>=8*bar&&at<9*bar),[20,20.625,21.25,21.875]);
  assert.ok(!kicks.some(at=>at>=16*bar&&at<20*bar));
  assert.ok(kicks.includes(20*bar));
});

test('the 32-bar techno arrangement loops on tempo, with a four-bar break and a reusable kit', () => {
  const {events,eighth}=captureLoop(MERIDIAN);
  assert.equal(MERIDIAN.bpm,132);
  const kick=events[0].buffer;
  const kicks=events.filter(event=>event.buffer===kick);
  assert.ok(kicks.every(event=>Math.abs(event.at/(2*eighth)-Math.round(event.at/(2*eighth)))<1e-6));
  assert.ok(!kicks.some(event=>event.at>=16*8*eighth&&event.at<20*8*eighth));
  assert.ok(kicks.some(event=>event.at===20*8*eighth));
});

test('every destination has an explicit score policy and planned chambers cues stay silent', () => {
  assert.deepEqual(Object.keys(SOUND_PROFILES).sort(), Object.keys(CAMPUS).sort());
  for (const [zone, profile] of Object.entries(SOUND_PROFILES)) {
    if (profile.music) assert.ok(TRACKS[profile.music], zone);
    if (profile.device) assert.equal(MUSIC_DEVICES[profile.device].zone, zone);
    for (const id of profile.ambience || []) assert.ok(AMBIENCE[id], zone);
  }
  const room = SOUND_PROFILES.judges_chambers;
  assert.equal(TRACKS[room.music].style, 'Light techno');
  assert.deepEqual(room.ambience, ['drill','buzz']);
  assert.equal(resolveScene('judges_chambers').music, null);
  assert.deepEqual(resolveScene('judges_chambers').ambience, []);
  assert.equal(resolveScene('unknown').music, null);
  assert.ok(!PLAYABLE_TRACKS.includes(room.music));
  assert.equal(normalizePrefs({sfx:0}).ambience, 0);
  assert.equal(normalizePrefs({sfx:0, ambience:0.4}).ambience, 0.4);
});

test('court suspends headphones for every phase and only a seated session has room sound', () => {
  for (const zone of ['great_hall','courtroom','district_court']) {
    for (const phase of [undefined,'recess','returning','session']) {
      const scene = resolveScene(zone, {...headphones, phase});
      const silent = zone === 'great_hall' || phase !== 'session';
      assert.equal(scene.headphonesPaused, true);
      assert.equal(scene.quiet, silent);
      assert.equal(scene.music, silent ? null : 'courtroom');
      assert.equal(scene.effects, silent ? 'none' : 'all');
      assert.deepEqual(scene.ambience, []);
      assert.equal(resolveScene(zone, {phase}).headphonesPaused, false);
    }
  }
  const p = {...freshState(), ...structuredClone(headphones), zone:'courtroom'};
  assert.throws(() => choose(p, 'headphones', 'office'), /take off/);
  choose(p, 'headphones', 'off');
  assert.equal(resolveScene('street', p).source, 'room');
  for (const zone of Object.keys(CAMPUS).filter(id => !SOUND_PROFILES[id].court)) {
    assert.equal(resolveScene(zone, headphones).music, 'street', zone);
  }
  assert.deepEqual(resolveScene('datacenter', headphones).ambience, ['fans']);
  assert.equal(resolveScene('judges_chambers', headphones).source, 'headphones');
});

test('automatic speech follows court, recording and mute rules even before audio unlocks', () => {
  const { voices, muted } = prefs;
  try {
    Object.assign(prefs, {voices:true, muted:false});
    setMusicZone('courtroom', {phase:'returning'});
    assert.equal(gameVoicesAllowed(), false);
    setMusicZone('courtroom', {phase:'session'});
    assert.equal(gameVoicesAllowed(), true);
    setRecordingActive(true);
    assert.equal(gameVoicesAllowed(), false);
    setMusicZone('great_hall');
    setRecordingActive(false);
    assert.equal(gameVoicesAllowed(), false);
    setMusicZone('conference_room');
    assert.equal(gameVoicesAllowed(), true);
    prefs.muted = true;
    assert.equal(gameVoicesAllowed(), false);
    Object.assign(prefs, {voices:false, muted:false});
    assert.equal(gameVoicesAllowed(), false);
  } finally {
    Object.assign(prefs, {voices, muted});
    setRecordingActive(false);
    setMusicZone('office');
  }
});

test('Shannon’s jukebox starts on swing, changes for free and rejects unavailable selections', () => {
  const p = freshState();
  assert.throws(() => choose(p, 'jukebox', 'office'), /Visit/);
  p.zone = 'sidebar';
  assert.equal(resolveScene(p.zone,p).music, 'sidebar');
  for (const track of PLAYABLE_TRACKS) {
    choose(p, 'jukebox', track);
    assert.equal(resolveScene(p.zone,p).music, track);
  }
  for (const track of ['assembly','fans','__proto__',{},null]) {
    assert.throws(() => choose(p, 'jukebox', track), /catalog/);
  }
  for (const device of ['headphones','apartment_speakers','associates_speakers','constructor',null]) {
    assert.throws(() => choose(p, device, 'sidebar'), /unavailable/);
  }
  choose(p, 'jukebox', 'off');
  assert.equal(resolveScene(p.zone,p).music, null);
  assert.equal(resolveScene('steakhouse',p).music, 'sidebar');
  assert.equal(p.gold, 0);
});

test('purchases require the right shop, charge once, and keep separate selections on reload', () => {
  const p = freshState();
  assert.throws(() => buy(p,'associates_speakers'), /need 250/);
  p.gold = 1000;
  assert.throws(() => buy(p,'headphones'), /Shipping Depot/);
  assert.throws(() => buy(p,'apartment_speakers'), /Shipping Depot/);
  p.zone = 'depot';
  assert.throws(() => buy(p,'associates_speakers'), /Office Upgrades/);
  buy(p,'headphones');
  assert.throws(() => buy(p,'headphones'), /already own/);
  buy(p,'apartment_speakers');
  p.zone='office';
  buy(p,'associates_speakers');
  assert.equal(p.gold,0);
  assert.throws(() => choose(p,'apartment_speakers','street'), /Visit/);
  p.zone='apartment';
  choose(p,'apartment_speakers','street');
  p.zone='associates';
  choose(p,'associates_speakers','partner');
  choose(p,'headphones','sidebar');
  const saved = normalizeSave(JSON.parse(JSON.stringify(p)));
  assert.equal(resolveScene('associates',saved).music,'sidebar');
  choose(saved,'headphones','off');
  assert.equal(resolveScene('associates',saved).music,'partner');
  assert.equal(resolveScene('apartment',saved).music,'street');
  assert.equal(resolveScene('office',saved).music,'office');
  assert.deepEqual(normalizeSave({gold:400}).listening,freshState().listening);
  assert.deepEqual(normalizeSave({listening:{headphones:'office',jukebox:'fans',apartment_speakers:'street'}}).listening,freshState().listening);
});

test('only the resident can set apartment audio and only that selection reaches guests', () => {
  const doc = freshDoc('resident@example.com', 1);
  doc.character = {...freshState(), zone:'apartment', upgrades:['headphones','apartment_speakers','associates_speakers']};
  choose(doc.character,'headphones','street');
  const set = (seq, atHome) => applyAccountAction(doc, {clientId:'resident', seq,
    action:{type:'select_music',device:'apartment_speakers',track:'partner',atHome:true}},
    2, Math.random, undefined, undefined, {atHome});
  assert.equal(set(1,false).body.ok, false);
  assert.equal(set(2,true).body.ok, true);
  const host = loadDoc(doc, doc.email, 3).character;
  const home = homeOf(host);
  assert.deepEqual(home.upgrades,['apartment_speakers']);
  assert.equal(home.speakerTrack,'partner');
  assert.ok(!Object.hasOwn(home,'listening'));
  assert.equal(resolveScene('apartment',host).music, 'street');
  const guest = {upgrades:['apartment_speakers'], listening:{apartment_speakers:'sidebar'}};
  try {
    setHomeView(home);
    assert.equal(resolveScene('apartment',{...guest,homeTrack:homeSpeakerTrack()}).music,'partner');
    setHomeView({...home,speakerTrack:'off'});
    assert.equal(resolveScene('apartment',{...guest,homeTrack:homeSpeakerTrack()}).music,null);
    assert.equal(resolveScene('apartment',{...headphones,homeTrack:homeSpeakerTrack()}).music,'street');
    setHomeView({upgrades:[]});
    assert.equal(resolveScene('apartment',{...guest,homeTrack:homeSpeakerTrack()}).music,'apartment');
  } finally { setHomeView(null); }
});

test('the free jukebox and upgrade speakers are reachable and have clickable cabinets', () => {
  const original = state.upgrades;
  try {
    for (const zone of [ZONES.sidebar,ZONES.associates,ZONES.apartment,MANSION]) {
      const prop = zone.props.find(p => p.device);
      const def = PROPS[prop.type];
      state.upgrades = [];
      if (prop.device !== 'jukebox') {
        assert.equal(prop.visible(), false);
        state.upgrades = [prop.device];
        assert.equal(prop.visible(), true);
      }
      const {x,y} = prop.interact.standAt;
      const walk = (u,v) => walkable(zone.id,u,v) && !zone.props.some(p => {
        const d = PROPS[p.type];
        return d.solid && (!p.visible || p.visible()) && u>=p.x && u<p.x+d.w && v>=p.y && v<p.y+d.h;
      });
      assert.ok(walk(x,y));
      assert.ok(findPath(walk,zone.w,zone.h,zone.spawn.x,zone.spawn.y,x,y));
      assert.ok(def.hitTest({viewScale:1,worldToScreen:() => ({x:50,y:50})},prop,50,25));
    }
  } finally { state.upgrades = original; }
});
