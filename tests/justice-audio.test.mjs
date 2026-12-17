import test from 'node:test';
import assert from 'node:assert/strict';
import { justiceReader, justiceVoice, voiceHint } from '../js/audio/justice.js';
import { gameVoicesAllowed, playJusticeGreeting, setMusicZone, setRecordingActive, stopJusticeGreeting } from '../js/audio/music.js';
import { chooseVoice, hush } from '../js/audio/voice.js';
import { DISTRICT_VISITORS, MARS_JUSTICES } from '../js/data/mars-court.js';
import { oralArgument } from '../js/ui/oral-argument.js';
import { prefs } from '../js/prefs.js';

const stock = [{ name: 'Samantha', lang: 'en-US' }, { name: 'Daniel', lang: 'en-GB' }];
test('the five speakers use distinct voices where possible and avoid novelty voices', () => {
  const voices = [...stock, ...['Daniel', 'Tom (Premium)', 'Rishi', 'Aaron', 'Fred'].map(name => ({ name, lang: 'en-US' }))];
  const picked = DISTRICT_VISITORS.map(j => chooseVoice(voices, justiceVoice(j.justiceId)).name);
  assert.equal(new Set(picked).size, 5);
  assert.ok(!picked.includes('Fred'));
  assert.deepEqual(picked, DISTRICT_VISITORS.map(j => chooseVoice([...voices].reverse(), justiceVoice(j.justiceId)).name));
});

test('the cast prefers natural voices and can fall back to an unlabelled voice', () => {
  const voice = name => ({name, lang:'en-US'});
  const choices = ['Daniel','Tom (Natural)','Guy (Neural)','Fred'].map(voice);
  for (const {justiceId} of MARS_JUSTICES) {
    if (justiceVoice(justiceId).gender==='male')
      assert.match(chooseVoice(choices,justiceVoice(justiceId)).name, /Natural|Neural/);
  }
  const narrator = justiceVoice('scj-001');
  assert.equal(narrator.pitch,1);
  assert.equal(narrator.gender,'male');
  assert.equal(chooseVoice([voice('Fred'),voice('English')],narrator).name,'English');
});

test('a dated rehearsal uses only its own timing and a natural pause before a closing question', () => {
  const { speechPlan } = globalThis.LawScapeSpeech;
  const voice = justiceVoice('scj-111', { wpm:151, articulation:174, gap:440 });
  const text = 'Read 42 U.S.C. § 1983 alongside Ames v. West. Which words matter?';
  const [setup,ask] = speechPlan(text,voice);
  assert.equal(setup.text,'Read 42 United States Code section 1983 alongside Ames versus West.');
  assert.equal(ask.text,'Which words matter?');
  assert.ok(setup.rate>voice.rate && ask.rate<voice.rate);
  assert.equal(setup.pause,170);
  assert.equal(ask.pause,0);
  assert.equal(justiceVoice('scj-111',{}).rate,1);
  const long = 'Suppose the tribunal received the petition in time and the record was complete, but the rules required a second notice before the clerk could enter judgment in the case.';
  const parts = speechPlan(long,voice);
  assert.ok(parts.every(p=>p.text.length<=160));
  assert.equal(parts.map(p=>p.text).join(' '),long);
  assert.match(parts[0].text,/complete,$/);
  assert.ok(parts[0].pause>0 && parts[0].pause<setup.pause);
});

function mockSpeech(t) {
  const { muted, voices } = prefs;
  const spoken = [], outcomes = [];
  const cancel = t.mock.fn();
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  globalThis.speechSynthesis = { getVoices: () => stock, speak: line => spoken.push(line), cancel };
  Object.assign(prefs, { muted: false, voices: true });
  const reader = justiceReader();
  t.after(() => {
    reader.stop();
    hush();
    stopJusticeGreeting();
    setRecordingActive(false);
    setMusicZone('office');
    Object.assign(prefs, { muted, voices });
    delete globalThis.Audio;
    delete globalThis.document;
    delete globalThis.speechSynthesis;
    delete globalThis.SpeechSynthesisUtterance;
  });
  const play = text => reader.play('scj-103', text, status => outcomes.push(status));
  return { reader, spoken, outcomes, play, cancel };
}

test('the quick argument automatically voices only the current bench line and stops on leave', t => {
  const { spoken, cancel } = mockSpeech(t);
  let scene;
  const choose = index => {
    const next = scene.choices.at(index);
    scene.onClose?.();
    next.fn?.();
  };
  oralArgument(next=>{scene=next;});
  assert.equal(spoken.length,0);
  choose(0);
  assert.equal(spoken[0].text, scene.text);
  choose(-1);
  assert.equal(spoken[1].text, scene.text);
  assert.equal(cancel.mock.callCount(),1);
  choose(1);
  assert.match(spoken[2].text,/missing two kilometres/);
  assert.equal(cancel.mock.callCount(),2);
  scene.onClose();
  assert.equal(cancel.mock.callCount(),3);
  prefs.voices=false;
  choose(0);
  assert.equal(spoken.length,3);
});

test('the bench and visiting judges use stock voices with stable per-character delivery', t => {
  const { reader, spoken } = mockSpeech(t);
  const cast = [...MARS_JUSTICES, ...DISTRICT_VISITORS];
  const keys = new Set();
  for (const { justiceId, surname } of cast) {
    const voice = justiceVoice(justiceId);
    keys.add(voice.key);
    assert.deepEqual(voice, justiceVoice(justiceId));
    const expected = ['Barrett', 'Ginsburg', 'Jackson', 'Kagan', 'Sotomayor'].includes(surname) ? stock[0] : stock[1];
    const done = t.mock.fn();
    assert.ok(reader.play(justiceId, 'Ames v. West.', done));
    const line = spoken.at(-1);
    assert.equal(line.voice, expected, surname);
    assert.equal(line.text, 'Ames versus West.');
    assert.equal(line.pitch, voice.pitch);
    assert.equal(line.rate, voice.rate);
    line.onend();
    line.onend();
    assert.equal(done.mock.callCount(), 1);
    assert.deepEqual(done.mock.calls[0].arguments, ['ended']);
    assert.equal(reader.playing, false);
  }
  assert.equal(keys.size, cast.length);
});

test('an explicit recess reading stops any greeting while ordinary room speech stays off', t => {
  const { play, spoken } = mockSpeech(t);
  const pause = t.mock.fn();
  globalThis.Audio = class { pause = pause; play() { return Promise.resolve(); } };
  setMusicZone('courtroom', { phase: 'recess' });
  const member = MARS_JUSTICES[0];
  assert.ok(playJusticeGreeting(member.justiceId, member.greeting));
  assert.equal(gameVoicesAllowed(), false);
  assert.ok(play('Read the answer.'));
  assert.equal(pause.mock.callCount(), 1);
  assert.equal(spoken.length, 1);
  assert.equal(gameVoicesAllowed(), false);
});

test('muted, disabled, recording, hidden and unavailable playback never starts or advances a turn', t => {
  const { play, reader, spoken, outcomes } = mockSpeech(t);
  prefs.muted = true;
  assert.match(voiceHint(), /unmute/i);
  assert.equal(play('Muted.'), false);
  Object.assign(prefs, { muted: false, voices: false });
  assert.match(voiceHint(), /character voices/i);
  assert.equal(play('Disabled.'), false);
  prefs.voices = true;
  setRecordingActive(true);
  assert.match(voiceHint(), /recording/i);
  assert.equal(play('Recorded hearing.'), false);
  setRecordingActive(false);
  globalThis.document = { hidden: true };
  assert.equal(play('Background.'), false);
  globalThis.document.hidden = false;
  delete globalThis.speechSynthesis;
  assert.match(voiceHint(), /unavailable/i);
  assert.equal(play('Unsupported.'), false);
  assert.equal(reader.playing, false);
  assert.deepEqual(spoken, []);
  assert.deepEqual(outcomes, []);
});

test('a long reply ends only after its last phrase and errors or interruptions settle just once', t => {
  const { play, reader, spoken, outcomes } = mockSpeech(t);
  const text = 'Which exact action did the grower authorize, and what should the agent do if the supplier changes a term?';
  assert.ok(play(text + ' ' + text));
  spoken[0].onend();
  spoken[0].onerror({ error: 'interrupted' });
  assert.ok(reader.playing);
  assert.deepEqual(outcomes, []);
  spoken[1].onend();
  assert.ok(play('Another reply.'));
  spoken[2].onerror({ error: 'synthesis-failed' });
  spoken[2].onend();
  assert.equal(reader.playing, false);
  assert.ok(play('Interrupted reply.'));
  spoken[3].onerror({ error: 'interrupted' });
  spoken[3].onend();
  assert.equal(reader.playing, false);
  assert.deepEqual(outcomes, ['ended', 'error', 'canceled']);
});

test('muting midway cancels a reading without queuing the remaining phrases', t => {
  const { play, reader, spoken, outcomes } = mockSpeech(t);
  assert.ok(play('Who gave the agent the authority to accept those terms? '.repeat(4)));
  prefs.muted = true;
  hush();
  spoken[0].onend();
  assert.equal(reader.playing, false);
  assert.equal(spoken.length, 1);
  assert.deepEqual(outcomes, ['canceled']);
});

test('bench pacing varies by speaker and a pause can be interrupted safely', t => {
  t.mock.timers.enable({apis:['setTimeout']});
  const { reader, spoken, outcomes } = mockSpeech(t);
  const chief = justiceVoice('scj-109');
  assert.ok(justiceVoice('scj-111').rate < chief.rate && chief.rate < justiceVoice('scj-115').rate);
  assert.ok(justiceVoice('scj-111').pauseMs > chief.pauseMs);
  assert.ok(reader.play('scj-109','First question. Second question. Last question.',s=>outcomes.push(s)));
  spoken[0].onend();
  spoken[0].onend();
  t.mock.timers.tick(chief.pauseMs - 1);
  assert.equal(spoken.length,1);
  t.mock.timers.tick(1);
  assert.equal(spoken[1].text,'Second question.');
  spoken[1].onend();
  reader.stop();
  t.mock.timers.tick(1000);
  assert.equal(spoken.length,2);
  assert.deepEqual(outcomes,[]);
});

test('skip, stop and closing an old panel cannot complete a turn or cancel a newer reader', t => {
  const { play, reader, spoken, outcomes, cancel } = mockSpeech(t);
  assert.ok(play('Skip me.'));
  assert.ok(play('Stop me.'));
  spoken[0].onend();
  assert.ok(reader.playing);
  reader.stop();
  spoken[1].onend();
  assert.deepEqual(outcomes, []);
  assert.ok(play('Another panel will take over.'));
  const other = justiceReader();
  assert.ok(other.play('scj-107', 'New answer.', status => outcomes.push(status)));
  assert.deepEqual(outcomes, ['canceled']);
  const previous = cancel.mock.callCount();
  reader.stop();
  spoken[2].onerror({ error: 'canceled' });
  spoken[2].onend();
  assert.equal(cancel.mock.callCount(), previous);
  assert.ok(other.playing);
  spoken[3].onend();
  assert.deepEqual(outcomes, ['canceled', 'ended']);
});
