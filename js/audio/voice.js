// Voices for the people across the conference table, through the browser's
// speech synthesis. No network, no audio files: whichever English voices the
// operating system offers. One voice is chosen per persona and kept for the
// session so a witness sounds like the same person from question to answer.

const personas = new Map();
let voicesCache = null;

export function voicesAvailable() {
  return typeof globalThis.speechSynthesis !== 'undefined' && typeof globalThis.SpeechSynthesisUtterance !== 'undefined';
}

function allVoices() {
  if (!voicesAvailable()) return [];
  const list = globalThis.speechSynthesis.getVoices() || [];
  if (list.length) voicesCache = list;
  return voicesCache || list;
}

// Pick a voice for a persona: English, matching the hinted gender by name when
// the platform says so, otherwise spread across the list by a stable hash.
const FEMALE_HINTS = /samantha|victoria|karen|moira|tessa|fiona|allison|ava|susan|zira|female|woman|serena|kate|anna|emma|joanna|salli|kendra|kimberly|ivy|amy|nicole|aria|jenny|libby|sonia/i;
const MALE_HINTS = /daniel|alex|fred|tom|lee|oliver|rishi|aaron|arthur|gordon|david|mark|george|male|man|james|matthew|joey|justin|brian|russell|guy|ryan|thomas|william/i;
function hash(text) { let h = 0; for (const ch of String(text)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
export function chooseVoice(voices, { key = 'default', gender = null } = {}) {
  const english = voices.filter((voice) => /^en[-_]/i.test(voice.lang || ''));
  const pool = english.length ? english : voices;
  if (!pool.length) return null;
  const hinted = gender === 'female' ? pool.filter((voice) => FEMALE_HINTS.test(voice.name) && !MALE_HINTS.test(voice.name))
    : gender === 'male' ? pool.filter((voice) => MALE_HINTS.test(voice.name) && !FEMALE_HINTS.test(voice.name)) : [];
  const candidates = hinted.length ? hinted : pool;
  return candidates[hash(key) % candidates.length];
}

export function personaVoice(persona) {
  const key = persona?.key || 'default';
  if (!personas.has(key)) personas.set(key, chooseVoice(allVoices(), persona || {}));
  return personas.get(key);
}

// Say a line. `persona` = { key, gender, pitch?, rate? }. Returns true if spoken.
export function speak(text, persona = {}, { enabled = true } = {}) {
  if (!enabled || !voicesAvailable()) return false;
  const clean = String(text || '').replace(/[“”]/g, '"').replace(/—/g, ', ').trim();
  if (!clean) return false;
  const utterance = new globalThis.SpeechSynthesisUtterance(clean);
  const voice = personaVoice(persona);
  if (voice) utterance.voice = voice;
  utterance.rate = persona.rate ?? 1.04;
  utterance.pitch = persona.pitch ?? (persona.gender === 'female' ? 1.12 : persona.gender === 'male' ? 0.9 : 1);
  utterance.volume = persona.volume ?? 1;
  try { globalThis.speechSynthesis.speak(utterance); } catch { return false; }
  return true;
}

export function hush() {
  if (voicesAvailable()) { try { globalThis.speechSynthesis.cancel(); } catch { /* nothing to stop */ } }
}

// Some browsers load the voice list late; ask once so the first line has a voice.
if (voicesAvailable() && typeof globalThis.speechSynthesis.addEventListener === 'function') {
  globalThis.speechSynthesis.addEventListener('voiceschanged', () => { voicesCache = null; personas.clear(); allVoices(); });
}
