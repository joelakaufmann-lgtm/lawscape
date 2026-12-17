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
// Classic script shared with the standalone practice reader. Empty bindings
// also let the game's file:// bundler include this dependency.
import {} from '../../assets/mars/rehearsal/speech.js';
const { hash, speechPlan } = globalThis.LawScapeSpeech;
export const chooseVoice = globalThis.LawScapeSpeech.chooseVoice;
export const rankVoice = globalThis.LawScapeSpeech.rankVoice;
export const spokenForm = globalThis.LawScapeSpeech.spokenForm;
export const sentences = globalThis.LawScapeSpeech.sentences;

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

export function personaVoice(persona) {
  const key = persona?.key || 'default';
  if (!personas.get(key)) personas.set(key, chooseVoice(allVoices(), persona || {}));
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

// One active reading. If accepted, onDone fires once, even on browsers that
// don't emit an end event after cancel(). A late event cannot revive a turn.
export function readSpeech(text, persona = {}, { explicitPlayback = false, narration = false, onDone } = {}) {
  const allowed = () => voicesAvailable() && gameVoicesAllowed(explicitPlayback) && !globalThis.document?.hidden;
  if (!allowed()) return false;
  const parts = speechPlan(text, persona);
  if (!parts.length) return false;
  if (reading) hush();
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
      const {text:phrase, rate, pause} = parts.shift();
      const line = new globalThis.SpeechSynthesisUtterance(phrase);
      job.line = line;
      const voice = personaVoice(persona);
      line.lang = voice?.lang || 'en-US';
      if (voice) line.voice = voice;
      Object.assign(line, deliveryFor(persona));
      if (rate) line.rate = rate;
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
        if (pause) {
          job.line = null;
          timer = setTimeout(next,pause);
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
