import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { MARS_JUSTICES } from '../js/data/mars-court.js';
import { prefs } from '../js/prefs.js';
import {
  applyAudioPrefs, gameVoicesAllowed, playJusticeGreeting, setMusicZone,
  setRecordingActive, stopJusticeGreeting,
} from '../js/audio/music.js';

const directory = 'assets/mars/justice-greetings';
const [first, second] = MARS_JUSTICES;
const play = member => playJusticeGreeting(member.justiceId, member.greeting);

function audioTest(t) {
  const clips = [];
  const { voices, muted } = prefs;
  const original = globalThis.Audio;
  globalThis.Audio = class {
    constructor(src) { this.src = src; clips.push(this); }
    play() { this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
  };
  Object.assign(prefs, { voices:true, muted:false });
  setMusicZone('courtroom', { phase:'recess' });
  t.after(() => {
    stopJusticeGreeting();
    Object.assign(prefs, { voices, muted });
    setRecordingActive(false);
    setMusicZone('office');
    if (original === undefined) delete globalThis.Audio;
    else globalThis.Audio = original;
  });
  return clips;
}

test('the nine local clips match their captions and no other dialogue can select audio', async t => {
  const clips = audioTest(t);
  const files = MARS_JUSTICES.map(j => j.justiceId + '.mp3');
  assert.equal(files.length, 9);
  assert.deepEqual((await readdir(directory)).filter(f => f.endsWith('.mp3')).sort(), files.sort());
  for (const j of MARS_JUSTICES) {
    assert.equal(play(j), true);
    const file = directory + '/' + j.justiceId + '.mp3';
    assert.equal(clips.at(-1).src, file);
    const mp3 = await readFile(file);
    assert.ok(mp3.includes(j.greeting), 'MP3 title must match the bubble for ' + j.surname);
    assert.equal(playJusticeGreeting(j.justiceId, 'My reading of the opinion is…'), false);
    assert.equal(playJusticeGreeting(j.justiceId, 'When does court sit?'), false);
  }
  assert.equal(playJusticeGreeting(first.justiceId, second.greeting), false);
  assert.equal(playJusticeGreeting('../other', first.greeting), false);
  assert.equal(clips.length, 9);
});

test('recess allows just the greeting, and room changes, mute, voices and recordings cut it off', t => {
  const clips = audioTest(t);
  assert.equal(gameVoicesAllowed(), false);
  for (const zone of ['courtroom', 'supreme_chambers']) {
    for (const phase of ['returning', 'session', undefined]) {
      setMusicZone(zone, { phase:'recess' });
      assert.ok(play(first));
      setMusicZone(zone, { phase });
      assert.ok(clips.at(-1).paused);
      assert.equal(play(first), false);
    }
  }
  for (const zone of ['great_hall', 'district_court', 'judges_chambers', 'office']) {
    setMusicZone(zone, { phase:'recess' });
    assert.equal(play(first), false);
  }
  setMusicZone('courtroom', { phase:'recess' });
  for (const change of [setRecordingActive,
    v => { prefs.muted = v; applyAudioPrefs(); },
    v => { prefs.voices = !v; applyAudioPrefs(); }]) {
    assert.ok(play(first));
    change(true);
    assert.ok(clips.at(-1).paused);
    assert.equal(play(first), false);
    change(false);
  }
});

test('replay replaces a clip, a late event cannot orphan its replacement, and missing audio is silent', t => {
  const clips = audioTest(t);
  assert.ok(play(first));
  assert.ok(play(second));
  assert.ok(clips[0].paused);
  clips[0].onended();
  stopJusticeGreeting();
  assert.ok(clips[1].paused);
  delete globalThis.Audio;
  assert.equal(play(first), false);
});
