import { readSpeech, hush, voicesAvailable } from './voice.js';
import { gameVoicesAllowed, stopJusticeGreeting } from './music.js';
import { prefs } from '../prefs.js';

// Stock, synthetic character voices. The cast and pitch are fictional.
// The device's speech engine may use a network service. Only play by request.
const delivery = {
  // Rate, pitch and cast slot. No acoustic sample for the visiting judges.
  'scj-101': [.94, .94, 0], 'scj-103': [1.02, .89, 1], 'scj-104': [.93, 1.02, 3],
  'scj-107': [.97, 1.03, 0], 'scj-108': [1, .99, 2],
};
// Ask Supreme Court 0.2.0, Oct 5–Dec 9, 2026 question turns. Use only
// aggregate pace and internal gap length to vary the rhythm of stock speech.
// [words/min, gap ms, cast slot, fictional pitch]. See docs/COURT-VOICES.md.
const rhythm = {
  'scj-109':[171,370,0,.98], 'scj-106':[145,450,1,.94], 'scj-110':[144,390,2,1],
  'scj-111':[141,550,0,1.02], 'scj-112':[167,420,1,.98], 'scj-113':[178,400,3,.97],
  'scj-114':[163,370,4,1.01], 'scj-115':[201,430,2,1.04], 'scj-116':[168,400,3,1],
};
export function justiceVoice(id) {
  const female = ['scj-107','scj-111','scj-112','scj-115','scj-116'].includes(id);
  if (rhythm[id]) {
    const [pace,gap,castSlot,pitch] = rhythm[id];
    // Engines already pause at punctuation and have different base speeds.
    const rate = Math.max(.91,Math.min(1.1, 1+(pace-165)/300));
    return {key:'court-'+id,gender:female?'female':'male',rate,pitch,castSlot,pauseMs:gap-270};
  }
  const [rate, pitch, castSlot] = delivery[id] || [.97, female ? 1.03 : .96];
  return { key: 'court-' + id, gender: female ? 'female' : 'male', rate, pitch, castSlot };
}

export function voiceHint() {
  if (!voicesAvailable()) return 'Speech is unavailable in this browser.';
  if (prefs.muted) return 'Press M to unmute the game.';
  if (!prefs.voices) return 'Enable Character voices in Settings.';
  if (!gameVoicesAllowed(true)) return 'Finish the recording first.';
  return '';
}

// Each panel owns one reader. Moving on or closing a panel cannot leave a
// queued line, advance a different scene, or silence a later conversation.
export function justiceReader() {
  let active = null;
  function stop() {
    if (!active) return;
    active = null;
    hush();
  }
  function play(id, text, done) {
    stop();
    if (voiceHint()) return false;
    stopJusticeGreeting();
    const token = active = {};
    const accepted = readSpeech(text.replace(/\bv\. /g, 'versus '), justiceVoice(id), {
      explicitPlayback: true,
      onDone(status) {
        if (token !== active) return;
        active = null;
        done(status);
      },
    });
    if (!accepted) active = null;
    return accepted;
  }
  return { play, stop, get playing() { return !!active; } };
}
