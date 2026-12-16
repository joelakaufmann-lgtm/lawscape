import test from 'node:test';
import assert from 'node:assert/strict';
import { createDepositionAudio } from '../js/audio/deposition.js';
import { chooseVoice, hush, readSpeech, sentences } from '../js/audio/voice.js';
import { openingEntries, questionEntries, startDeposition } from '../js/deposition.js';
import { sceneFor, sceneDuration, speechMs } from '../js/deposition-scene.js';
import { prefs } from '../js/prefs.js';

function table(t) {
  const spoken = [], bubbles = new Map();
  const { muted, voices } = prefs;
  Object.assign(prefs, { muted: false, voices: true });
  globalThis.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
  globalThis.speechSynthesis = {
    getVoices: () => [],
    speak(line) { spoken.push(line); },
    cancel() {}, // Some engines never send a cancellation event.
  };
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  t.mock.method(performance, 'now', () => Date.now());
  const audio = createDepositionAudio(bubbles, key => ({ key }));
  t.after(() => {
    audio.clear();
    hush();
    Object.assign(prefs, { muted, voices });
    delete globalThis.SpeechSynthesisUtterance;
    delete globalThis.speechSynthesis;
  });
  return { ...audio, spoken, bubbles, tick: ms => t.mock.timers.tick(ms) };
}

test('Samantha and voices labeled Female are not mistaken for male voices', () => {
  for (const name of ['Samantha', 'Google UK English Female']) {
    const voices = [{ name, lang: 'en-US' }, { name: 'Daniel (Premium)', lang: 'en-GB' }];
    assert.equal(chooseVoice(voices, { gender: 'female' }).name, name);
    assert.equal(chooseVoice(voices, { gender: 'male' }).name, 'Daniel (Premium)');
  }
});

test('the opening follows actual utterance ends, including when speech outlasts the old auto-advance', t => {
  const { play, spoken, bubbles, tick } = table(t);
  const lines = sceneFor(openingEntries(startDeposition('demo', 'take')));
  let completed = 0;
  play(lines, 'me', () => completed++);
  const durations = [4500, 6000, 3000, 800, 4500];
  const pauses = [180, 40, 380, 260, 260];
  for (const [i, line] of lines.entries()) {
    tick(durations[i]);
    assert.equal(spoken.length, i + 1);
    assert.equal(spoken[i].text, line.text);
    assert.equal(bubbles.get('npc:' + line.npc).text, line.text);
    spoken[i].onend();
    tick(pauses[i] - 1);
    assert.equal(spoken.length, i + 1);
    assert.equal(completed, 0);
    tick(1);
  }
  assert.ok(performance.now() > sceneDuration(lines));
  assert.equal(completed, 1);
  assert.equal(bubbles.size, 0);
  assert.ok(spoken.at(-2).rate < spoken.at(-1).rate, 'the witness takes more time than counsel');
});

test('spectators queue continuations and never hear a canceled turn restart', t => {
  const { play, clear, spoken, bubbles, tick } = table(t);
  const lines = sceneFor([
    { who: 'you', text: 'Objection.' },
    { who: 'examiner', text: 'I will rephrase. Did you see Mr. Penrose?' },
    { who: 'witness', text: 'No.' },
  ]);
  play(lines.slice(0,2), 'host');
  play(lines.slice(2), 'host');
  assert.equal(bubbles.get('host').text, 'Objection.');
  assert.equal(spoken.length, 0, 'the player is never voiced');
  tick(speechMs('Objection.'));
  assert.equal(spoken[0].text, lines[1].text);
  spoken[0].onend();
  tick(380);
  assert.equal(spoken[1].text, 'No.');
  clear();
  spoken[1].onend();
  tick(30000);
  assert.equal(bubbles.size, 0);
  assert.equal(spoken.length, 2);
});

test('mute and failed voices fall back to caption timing without delaying the next question', t => {
  const { play, spoken, bubbles, tick } = table(t);
  const lines = sceneFor([{ who: 'reporter', text: 'Do you swear?' }, { who: 'witness', text: 'I do.' }]);
  let done = 0;
  play(lines, 'me', () => ++done);
  tick(750);
  prefs.muted = true;
  hush();
  tick(1050);
  assert.equal(bubbles.get('npc:depo_witness').text, 'I do.');
  tick(1800);
  assert.equal(done, 1);
  assert.equal(spoken.length, 1);
  prefs.muted = false;
  play(lines, 'me', () => ++done);
  spoken[1].onerror({ error: 'synthesis-failed' });
  tick(1800);
  tick(1800);
  assert.equal(done, 2);
  assert.equal(spoken.length, 2, 'a failed voice is not retried for each page');
});

test('a long reading preserves honorifics and numbers, fires one completion and recovers from a missing event', t => {
  const { spoken, tick } = table(t);
  const lines = sceneFor(questionEntries({ ...startDeposition('demo', 'defend'), turn: 2 }));
  assert.ok(lines.some(line => line.text.includes('Mr. Penrose')));
  const question = 'Ms. Goodman, did Mr. Penrose pay 4.50 at 9:14 a.m. on Tuesday?';
  assert.deepEqual(sentences(question + ' I do not remember.'), [question, 'I do not remember.']);
  const text = [question, question, question].join(' ');
  const outcomes = [];
  const read = line => readSpeech(line, {}, { onDone: status => outcomes.push(status) });
  assert.ok(read(text));
  assert.equal(spoken.length, 1);
  spoken[0].onend();
  spoken[0].onend();
  assert.equal(spoken.map(line => line.text).join(' '), text);
  assert.deepEqual(outcomes, []);
  spoken[1].onend();
  assert.ok(read('Next.'));
  tick(8000);
  spoken[2].onend();
  assert.ok(read('Last.'));
  hush();
  spoken[3].onerror({ error: 'interrupted' });
  assert.deepEqual(outcomes, ['ended', 'error', 'canceled']);
});
