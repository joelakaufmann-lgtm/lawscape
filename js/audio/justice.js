import { readSpeech, hush, voicesAvailable } from './voice.js';
import { gameVoicesAllowed, stopJusticeGreeting } from './music.js';
import { prefs } from '../prefs.js';

// Stock, synthetic character voices. The cast and pitch are fictional.
// The device's speech engine may use a network service. Read chat replies
// only by request. Oral arguments may read new public questions automatically.
const delivery = {
  // Rate, pitch and cast slot. No acoustic sample for the visiting judges.
  'scj-101': [.94, .97, 0], 'scj-103': [1.02, .96, 1], 'scj-104': [.93, 1.02, 3],
  'scj-107': [.97, 1.02, 0], 'scj-108': [1, .99, 2],
};
// Ask Supreme Court 0.3.1, Oct 5–Dec 9, 2026 question turns.
// [words/min, words/min excluding quiet gaps, median gap ms].
// See docs/COURT-VOICES.md. Rehearsals supply their own dated seat instead.
const rhythm = {
  'scj-109':[171,181,370], 'scj-106':[145,156,450], 'scj-110':[144,156,390],
  'scj-111':[141,171,550], 'scj-112':[167,185,420], 'scj-113':[178,189,400],
  'scj-114':[163,172,370], 'scj-115':[201,207,430], 'scj-116':[168,183,400],
};
export function justiceVoice(id, seat) {
  if (rhythm[id]) {
    const [wpm,articulation,gap] = rhythm[id];
    return globalThis.LawScapeSpeech.benchVoice(id, seat || {wpm,articulation,gap});
  }
  // Historical exhibits share a neutral narrator. There are no delivery
  // measurements for these speakers in the source collection.
  const [rate, pitch, castSlot] = delivery[id] || [.96, 1, 0];
  return { key: 'court-' + id, gender: id==='scj-107' ? 'female' : 'male',
    rate, pitch, castSlot, court:true, pauseMs:delivery[id] ? 0 : 150 };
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
  function play(id, text, done, seat) {
    stop();
    if (voiceHint()) return false;
    stopJusticeGreeting();
    const token = active = {};
    const accepted = readSpeech(text, justiceVoice(id,seat), {
      explicitPlayback: true,
      onDone(status) {
        if (token !== active) return;
        active = null;
        done?.(status);
      },
    });
    if (!accepted) active = null;
    return accepted;
  }
  return { play, stop, get playing() { return !!active; } };
}
