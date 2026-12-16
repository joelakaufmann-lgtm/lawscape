// Voices for the people across the conference table, through the browser's
// speech synthesis. No network, no audio files: whichever English voices the
// operating system offers, ranked so the most natural ones are used first. One
// voice is chosen per persona and kept for the session so a witness sounds like
// the same person from question to answer.
//
// WebKit (Safari) refuses speech until the page has spoken once from a user
// gesture, and online every line arrives after a server round trip, long after
// the click. `primeSpeech()` speaks a silent utterance from the first gesture
// so the lines that follow are allowed; `speechStatus()` reports what happened.

import { gameVoicesAllowed, lowerScore } from './music.js';
let currentLine=null;
// Only authored event captions reach this path. Never speak chat or input.
export function narrate(text,key='professor',volume=1,explicitPlayback=false){
  if(!gameVoicesAllowed(explicitPlayback)||!voicesAvailable()||!text||globalThis.document?.hidden)return false;
  hush();
  const persona={key,gender:key==='professor'?'male':null,robot:key==='cafe'||key==='pix'};
  const line=new globalThis.SpeechSynthesisUtterance(spokenForm(text));
  const voice=personaVoice(persona);
  if(voice)line.voice=voice;
  Object.assign(line,deliveryFor(persona));
  line.volume=Math.max(0,Math.min(volume,1));
  const finish=()=>{
    if(currentLine!==line)return;
    currentLine=null;clearTimeout(timer);lowerScore(false);
  };
  const timer=setTimeout(finish,Math.max(8000,text.length*130));
  line.onend=line.onerror=finish;
  currentLine=line;lowerScore(true);
  try{globalThis.speechSynthesis.speak(line);return true;}catch{finish();return false;}
}
export function endNarration(){if(currentLine)hush();}
const personas = new Map();
let voicesCache = null;
let primed = false;
let lastError = null;
let spoken = 0;

export function voicesAvailable() {
  return typeof globalThis.speechSynthesis !== 'undefined' && typeof globalThis.SpeechSynthesisUtterance !== 'undefined';
}

function allVoices() {
  if (!voicesAvailable()) return [];
  const list = globalThis.speechSynthesis.getVoices() || [];
  if (list.length) voicesCache = list;
  return voicesCache || list;
}

// Quality ranking by name: the platforms label their better voices.
const PREMIUM = /premium|enhanced|natural|neural|siri|wavenet|studio|journey|\(hd\)/i;
const GOOD = /google|microsoft|aria|jenny|guy|libby|sonia|ryan|samantha|daniel|karen|moira|tessa|ava|allison|susan|tom|oliver|serena|kate/i;
const NOVELTY = /compact|espeak|eloquence|zarvox|bells|boing|bubbles|cellos|whisper|trinoids|albert|bad news|good news|bahh|jester|organ|superstar|wobble|junior|kathy|ralph|hysterical|deranged|rocko|shelley|grandma|grandpa|\bflo\b|sandy|reed|eddy|fred|novelty|pipe organ/i;
export function rankVoice(voice) {
  const name = String(voice?.name || ''), lang = String(voice?.lang || '');
  let score = 0;
  if (PREMIUM.test(name)) score += 4;
  if (GOOD.test(name)) score += 2;
  if (NOVELTY.test(name)) score -= 6;
  if (/^en[-_](us|gb)/i.test(lang)) score += 1;
  if (voice?.default) score += 0.3;
  return score;
}

// Pick a voice for a persona: English, matching the hinted gender by name when
// the platform says so, the best-ranked tier, then spread across that tier by a
// stable hash so two witnesses do not share a voice when they need not.
const FEMALE_HINTS = /samantha|victoria|karen|moira|tessa|fiona|allison|ava|susan|zira|female|woman|serena|kate|anna|emma|joanna|salli|kendra|kimberly|ivy|amy|nicole|aria|jenny|libby|sonia|zoe|nicky|siri voice 1|siri voice 2/i;
const MALE_HINTS = /daniel|alex|fred|tom|lee|oliver|rishi|aaron|arthur|gordon|david|mark|george|male|man|james|matthew|joey|justin|brian|russell|guy|ryan|thomas|william|evan|nathan|siri voice 3|siri voice 4/i;
function hash(text) { let h = 0; for (const ch of String(text)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
export function chooseVoice(voices, { key = 'default', gender = null } = {}) {
  const english = voices.filter((voice) => /^en[-_]/i.test(voice.lang || ''));
  const pool = english.length ? english : voices;
  if (!pool.length) return null;
  const hinted = gender === 'female' ? pool.filter((voice) => FEMALE_HINTS.test(voice.name) && !MALE_HINTS.test(voice.name))
    : gender === 'male' ? pool.filter((voice) => MALE_HINTS.test(voice.name) && !FEMALE_HINTS.test(voice.name)) : [];
  const candidates = hinted.length ? hinted : pool;
  const best = Math.max(...candidates.map(rankVoice));
  const tier = candidates.filter((voice) => rankVoice(voice) === best);
  return tier[hash(key) % tier.length];
}

export function personaVoice(persona) {
  const key = persona?.key || 'default';
  if (!personas.has(key)) personas.set(key, chooseVoice(allVoices(), persona || {}));
  return personas.get(key);
}

// Delivery. Pitch stays near the voice's own; a small per-persona offset keeps
// two people apart. Robots speak low and even.
export function deliveryFor(persona = {}) {
  const wobble = ((hash(persona.key || 'default') % 7) - 3) / 100; // −0.03 … +0.03
  if (persona.robot) return { rate: persona.rate ?? 0.92, pitch: persona.pitch ?? 0.7 };
  const base = persona.gender === 'female' ? 1.04 : persona.gender === 'male' ? 0.96 : 1;
  return { rate: persona.rate ?? Math.min(1.02, Math.max(0.92, 0.97 + wobble)), pitch: persona.pitch ?? Math.min(1.08, Math.max(0.92, base + wobble)) };
}

// Text as it should be read aloud: citations in words, dashes as pauses.
export function spokenForm(text) {
  return String(text ?? '')
    .replace(/Fed\. R\. Civ\. P\./g, 'Federal Rule of Civil Procedure')
    .replace(/Cal\. Code Civ\. Proc\./g, 'California Code of Civil Procedure')
    .replace(/§§\s*/g, 'sections ').replace(/§\s*/g, 'section ')
    .replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, ', ').replace(/\s+/g, ' ').trim();
}
// One utterance per sentence gives a natural pause between them.
export function sentences(text) {
  return (String(text ?? '').match(/[^.!?…]+(?:[.!?…]+["')\]]*|$)/g) || []).map((part) => part.trim()).filter(Boolean);
}

function utter(text, persona, volume) {
  const utterance = new globalThis.SpeechSynthesisUtterance(text);
  const voice = personaVoice(persona);
  if (voice) utterance.voice = voice;
  const delivery = deliveryFor(persona);
  utterance.rate = delivery.rate;
  utterance.pitch = delivery.pitch;
  utterance.volume = volume;
  utterance.onerror = (event) => { if (event?.error !== 'interrupted' && event?.error !== 'canceled') lastError = event?.error || 'error'; };
  utterance.onend = () => { spoken += 1; };
  globalThis.speechSynthesis.speak(utterance);
}

// Say a line. `persona` = { key, gender, robot?, pitch?, rate?, volume? }. Returns true if queued.
export function speak(text, persona = {}, { enabled = true } = {}) {
  if (!enabled || !voicesAvailable()) return false;
  const parts = sentences(spokenForm(text));
  if (!parts.length) return false;
  try { for (const part of parts) utter(part, persona, persona.volume ?? 1); } catch { lastError = 'exception'; return false; }
  return true;
}

// Speak silence from a user gesture so the browser lets later lines through.
export function primeSpeech() {
  if (primed || !voicesAvailable()) return primed;
  try {
    const utterance = new globalThis.SpeechSynthesisUtterance(' ');
    utterance.volume = 0;
    utterance.onerror = (event) => { if (event?.error && event.error !== 'interrupted' && event.error !== 'canceled') lastError = event.error; };
    globalThis.speechSynthesis.speak(utterance);
    primed = true;
  } catch { lastError = 'exception'; }
  return primed;
}

export function hush() {
  currentLine?.onend();
  if (voicesAvailable()) { try { globalThis.speechSynthesis.cancel(); } catch { /* nothing to stop */ } }
}

// For the Settings panel: what the browser offers and whether it has refused.
export function speechStatus() {
  const voices = allVoices();
  return {
    available: voicesAvailable(), primed, spoken, lastError, voices: voices.length,
    chosen: [...personas.entries()].filter(([, voice]) => voice).map(([key, voice]) => ({ key, name: voice.name, lang: voice.lang })),
  };
}
export function clearSpeechError() { lastError = null; }

// Some browsers load the voice list late; ask once so the first line has a voice.
if (voicesAvailable() && typeof globalThis.speechSynthesis.addEventListener === 'function') {
  globalThis.speechSynthesis.addEventListener('voiceschanged', () => { voicesCache = null; personas.clear(); allVoices(); });
}
