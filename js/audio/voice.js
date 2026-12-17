// The browser provides the available voices, which can include online services.
// English voices are ranked so the most natural ones are used first. One
// voice is chosen per persona and kept for the session so a witness sounds like
// the same person from question to answer.
//
// WebKit (Safari) refuses speech until the page has spoken once from a user
// gesture, and online every line arrives after a server round trip, long after
// the click. `primeSpeech()` speaks a silent utterance from the first gesture
// so the lines that follow are allowed; `speechStatus()` reports what happened.

import { gameVoicesAllowed, lowerScore } from './music.js';
let reading = null;
// Only authored event captions reach this path. Never speak chat or input.
export function narrate(text,key='professor',volume=1,explicitPlayback=false){
  const persona=key==='professor' ? {key,gender:'male',castSlot:2,rate:.94,pitch:1.04,pauseMs:155,volume}
    : {key,robot:key==='cafe'||key==='pix',volume};
  return readSpeech(text,persona,{explicitPlayback,narration:true});
}
export function endNarration(){if(reading?.narration)hush();}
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
const MALE_HINTS = /daniel|alex|fred|tom|lee|oliver|rishi|aaron|arthur|gordon|david|mark|george|\b(?:male|man)\b|james|matthew|joey|justin|brian|russell|guy|ryan|thomas|william|evan|nathan|siri voice 3|siri voice 4/i;
function hash(text) { let h = 0; for (const ch of String(text)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
export function chooseVoice(voices, { key = 'default', gender = null, castSlot } = {}) {
  const english = voices.filter((voice) => /^en[-_]/i.test(voice.lang || ''));
  const pool = english.length ? english : voices;
  if (!pool.length) return null;
  const hinted = gender === 'female' ? pool.filter((voice) => FEMALE_HINTS.test(voice.name) && !MALE_HINTS.test(voice.name))
    : gender === 'male' ? pool.filter((voice) => MALE_HINTS.test(voice.name) && !FEMALE_HINTS.test(voice.name)) : [];
  const candidates = hinted.length ? hinted : pool;
  // For a back-and-forth scene, distribute the speakers across the
  // available natural voices, even if one voice outranks all the others.
  if (Number.isInteger(castSlot) && hinted.length) {
    const distinct = new Map();
    for (const voice of hinted) {
      if (!NOVELTY.test(voice.name)) distinct.set(voice.name, voice);
    }
    const cast = [...distinct.values()].sort((a, b) => rankVoice(b) - rankVoice(a) || a.name.localeCompare(b.name));
    if (cast.length) return cast[castSlot % cast.length];
  }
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
// Keep titles, times, initials and decimals intact. "Ms. Goodman" and
// "2 a.m. round" both occur in the conference-room questions.
export function sentences(text) {
  const parts = [];
  for (const part of String(text ?? '').match(/\S[\s\S]*?(?:[.!?…]+["')\]]*(?=\s|$)|$)/g) || []) {
    if (/\b(?:Mr|Mrs|Ms|Dr|Prof|Jr|Sr|vs?|[ap]\.m|[A-Z])\.$/i.test(parts.at(-1) || '')) parts[parts.length-1] += ' ' + part;
    else parts.push(part);
  }
  return parts;
}

// Let the engine phrase short sentences together. Bound long readings so a
// stalled voice can recover without waiting for an entire paragraph.
function phrases(text, limit = 160) {
  if (text.length <= limit) return [text];
  const parts = [];
  for (let sentence of sentences(text)) {
    while (sentence.length > limit) {
      const cut = sentence.lastIndexOf(' ', limit);
      const end = cut > 0 ? cut : limit;
      parts.push(sentence.slice(0, end));
      sentence = sentence.slice(end).trimStart();
    }
    if (parts.length && parts.at(-1).length + 1 + sentence.length <= limit) parts[parts.length - 1] += ' ' + sentence;
    else parts.push(sentence);
  }
  return parts;
}

// One active reading. If accepted, onDone fires once, even on browsers that
// don't emit an end event after cancel(). A late event cannot revive a turn.
export function readSpeech(text, persona = {}, { explicitPlayback = false, narration = false, onDone } = {}) {
  const allowed = () => voicesAvailable() && gameVoicesAllowed(explicitPlayback) && !globalThis.document?.hidden;
  const words = spokenForm(text);
  if (!words || !allowed()) return false;
  if (reading) hush();
  const parts = persona.pauseMs ? sentences(words).flatMap(s=>phrases(s)) : phrases(words);
  const job = { narration, finish };
  reading = job;
  lowerScore(true);
  let timer;
  function finish(status) {
    if (reading !== job) return;
    clearTimeout(timer);
    reading = null;
    lowerScore(false);
    if (status !== 'ended') {
      try { globalThis.speechSynthesis.cancel(); } catch { /* already stopped */ }
    }
    onDone?.(status);
  }
  function next() {
    if (!parts.length) return finish('ended');
    if (!allowed()) return finish('canceled');
    try {
      const phrase = parts.shift();
      const line = new globalThis.SpeechSynthesisUtterance(phrase);
      job.line = line;
      const voice = personaVoice(persona);
      if (voice) line.voice = voice;
      Object.assign(line, deliveryFor(persona));
      line.volume = Math.max(0, Math.min(persona.volume ?? 1, 1));
      line.onerror = event => {
        if (reading !== job || job.line !== line) return;
        if (['interrupted', 'canceled'].includes(event?.error)) return finish('canceled');
        lastError = event?.error || 'error';
        finish('error');
      };
      line.onend = () => {
        if (reading !== job || job.line !== line) return;
        clearTimeout(timer);
        spoken++;
        if (parts.length && persona.pauseMs && /[.!?…]["')\]]*$/.test(phrase)) {
          job.line = null;
          timer = setTimeout(next,persona.pauseMs);
        } else next();
      };
      timer = setTimeout(() => line.onerror({error:'timeout'}), Math.max(8000, phrase.length * 130));
      globalThis.speechSynthesis.speak(line);
    } catch {
      lastError = 'exception';
      finish('error');
    }
  }
  next();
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
  if (reading) return reading.finish('canceled');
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
