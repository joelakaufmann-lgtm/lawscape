import { readSpeech, hush, voicesAvailable } from './voice.js';
import { gameVoicesAllowed, stopJusticeGreeting } from './music.js';
import { prefs } from '../prefs.js';

// Stock, synthetic character voices. These delivery differences are fictional.
// The device's speech engine may use a network service. Only play by request.
const delivery = {
  // Rate, pitch and position among the available voices for that part.
  'scj-101': [.94, .94, 0], 'scj-103': [1.02, .89, 1], 'scj-104': [.93, 1.02, 3],
  'scj-107': [.97, 1.03, 0], 'scj-108': [1, .99, 2],
};
export function justiceVoice(id) {
  const female = ['scj-107','scj-111','scj-112','scj-115','scj-116'].includes(id);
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
