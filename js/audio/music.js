// Original score, synthesized in the browser. No audio files: every theme is
// a short chord chart plus a melody line, played by a small Web Audio band
// (pad, bass, lead, light percussion) through a shared echo.
//
// Browsers only allow sound after a user gesture, so nothing starts until
// unlockAudio() runs from a click or key press.

import { prefs } from '../prefs.js';

let ctx = null;
let musicBus = null, sfxBus = null, echo = null;
let timer = null;
let current = null;      // { id, theme, step, nextAt, gain }
let wanted = 'office';
let paused = false;      // the deposition table asks for silence

const midi = (note) => 440 * Math.pow(2, (note - 69) / 12);

// Chords are MIDI note lists; `lead` holds one melody note (or 0 for a rest)
// per eighth note, eight to the bar, looping over the whole progression.
const THEMES = {
  // Warm and unhurried: the firm's main floor.
  office: {
    bpm: 84, swing: 0, pad: 'triangle', leadWave: 'triangle', drums: 'soft',
    chords: [[53, 57, 60, 64], [50, 53, 57, 60], [55, 58, 62, 65], [48, 52, 55, 58]],
    lead: [72, 0, 69, 0, 65, 0, 69, 72, 74, 0, 72, 0, 69, 0, 0, 0, 70, 0, 67, 0, 65, 0, 62, 65, 67, 0, 64, 0, 60, 0, 0, 0],
  },
  // Corner offices: slower, darker wood, a little gravitas.
  partner: {
    bpm: 72, swing: 0, pad: 'sawtooth', leadWave: 'sine', drums: 'none',
    chords: [[50, 53, 57, 60], [46, 50, 53, 57], [48, 52, 55, 59], [45, 49, 52, 55]],
    lead: [69, 0, 0, 65, 0, 0, 62, 0, 65, 0, 0, 0, 0, 0, 0, 0, 67, 0, 0, 64, 0, 0, 60, 0, 61, 0, 0, 64, 0, 0, 0, 0],
  },
  // Associates' Floor: a steady study beat.
  associates: {
    bpm: 78, swing: 0.12, pad: 'triangle', leadWave: 'sine', drums: 'lofi',
    chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65]],
    lead: [76, 0, 72, 0, 0, 69, 0, 0, 72, 0, 0, 0, 69, 0, 67, 0, 71, 0, 67, 0, 0, 64, 0, 0, 67, 0, 0, 0, 62, 0, 0, 0],
  },
  // The Judicial Dome: old brass town meets neon — brisk, in a minor key.
  street: {
    bpm: 104, swing: 0, pad: 'sawtooth', leadWave: 'square', drums: 'drive',
    chords: [[50, 53, 57, 60], [50, 53, 57, 60], [46, 50, 53, 57], [48, 52, 55, 58]],
    lead: [74, 0, 0, 72, 0, 69, 0, 0, 65, 0, 69, 0, 72, 0, 0, 0, 74, 0, 0, 77, 0, 74, 0, 0, 72, 0, 67, 0, 69, 0, 0, 0],
  },
  // Courtroom: slow organ, room for the echo.
  courtroom: {
    bpm: 58, swing: 0, pad: 'square', leadWave: 'triangle', drums: 'none',
    chords: [[45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59], [40, 47, 52, 56]],
    lead: [0, 0, 69, 0, 0, 0, 72, 0, 0, 0, 69, 0, 65, 0, 0, 0, 0, 0, 67, 0, 0, 0, 71, 0, 0, 0, 68, 0, 64, 0, 0, 0],
  },
  // Shannon’s: after-hours swing with a walking bass.
  sidebar: {
    bpm: 112, swing: 0.3, pad: 'triangle', leadWave: 'triangle', drums: 'swing', walk: true,
    chords: [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [45, 49, 52, 55]],
    lead: [0, 72, 0, 74, 77, 0, 74, 0, 71, 0, 0, 67, 0, 71, 74, 0, 0, 72, 0, 67, 64, 0, 67, 0, 69, 0, 0, 64, 0, 61, 0, 0],
  },
  // Home: a music-box lullaby.
  apartment: {
    bpm: 70, swing: 0, pad: 'sine', leadWave: 'sine', drums: 'none', high: true,
    chords: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]],
    lead: [76, 0, 79, 0, 76, 0, 72, 0, 76, 0, 72, 0, 69, 0, 0, 0, 77, 0, 72, 0, 69, 0, 72, 0, 74, 0, 71, 0, 67, 0, 0, 0],
  },
};

// An ambient theme has no band: `startAmbient` runs looping sources instead.
THEMES.datacenter = { ambient: 'hum' };

const ZONE_THEMES = {
  tailor: 'apartment', depot: 'associates', widget: 'associates', law_library: 'partner', lq_hq: 'associates', lq_lobby:'associates', lq_lab:'associates', lq_conference:'partner', district_court: 'courtroom', barbershop: 'apartment', steakhouse: 'sidebar',
  office: 'office', conference_room: 'office',
  corner_office: 'partner', linda_office: 'partner',
  associates: 'associates', street: 'street', courtroom: 'courtroom', great_hall: 'courtroom', sidebar: 'sidebar',
  apartment: 'apartment', lobby: 'apartment', hallway: 'apartment', datacenter: 'datacenter',
};

function levels() {
  if (!ctx) return;
  const t = ctx.currentTime;
  // Silence the entire score, including queued notes and the shared delay.
  // The fans are room sound and remain audible with the Music slider at zero.
  const ambient = THEMES[wanted].ambient;
  musicBus.gain.setTargetAtTime(prefs.muted || ambient ? 0 : prefs.music * 0.5, t, ambient ? 0.006 : 0.08);
  sfxBus.gain.setTargetAtTime(prefs.muted ? 0 : prefs.sfx * 0.8, t, 0.03);
}

// Call after changing prefs.music / prefs.sfx / prefs.muted.
export function applyAudioPrefs() { levels(); }

export function audioContext() { return ctx; }
export function sfxOutput() { return sfxBus; }

// Start (or resume) the audio engine. Safe to call on every gesture.
export function unlockAudio() {
  const AudioCtor = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AudioCtor) return false;
  if (!ctx) {
    ctx = new AudioCtor();
    const out = ctx.createDynamicsCompressor();
    out.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(out);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0; sfxBus.connect(out);
    // A soft two-tap echo stands in for a room.
    echo = ctx.createGain(); echo.gain.value = 0.28;
    const delay = ctx.createDelay(1); delay.delayTime.value = 0.29;
    const feedback = ctx.createGain(); feedback.gain.value = 0.34;
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 2200;
    echo.connect(delay); delay.connect(tone); tone.connect(feedback); feedback.connect(delay); tone.connect(musicBus);
    levels();
    timer = setInterval(schedule, 60);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return true;
}

// Pick the theme for a zone; the change crossfades on the next scheduler tick.
export function setMusicZone(zoneId) {
  wanted = ZONE_THEMES[zoneId] || 'office';
  levels();
}
// Fade the score out (and back in) without forgetting the zone's theme.
export function setMusicPaused(on) { paused = !!on; }
export function musicPaused() { return paused; }

function voice(wave, freq, at, length, level, dest, { attack = 0.02, release = 0.2, cutoff = 0, detune = 0 } = {}) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave; osc.frequency.value = freq; osc.detune.value = detune;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(level, at + attack);
  gain.gain.setValueAtTime(level, at + Math.max(attack, length - release * 0.5));
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length + release);
  let node = osc;
  if (cutoff) {
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = cutoff;
    osc.connect(filter); node = filter;
  }
  node.connect(gain); gain.connect(dest);
  osc.start(at); osc.stop(at + length + release + 0.05);
}

let noiseBuffer = null, ambientBuffer = null;
function whiteNoise(seconds) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
function noise(at, length, level, dest, highpass = 6000) {
  if (!noiseBuffer) noiseBuffer = whiteNoise(0.5);
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'highpass'; filter.frequency.value = highpass;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(level, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  src.connect(filter); filter.connect(gain); gain.connect(dest);
  src.start(at); src.stop(at + length + 0.02);
}

function kick(at, level, dest) {
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.frequency.setValueAtTime(120, at); osc.frequency.exponentialRampToValueAtTime(42, at + 0.14);
  gain.gain.setValueAtTime(level, at); gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
  osc.connect(gain); gain.connect(dest); osc.start(at); osc.stop(at + 0.25);
}

// One eighth-note step of a theme.
function playStep(track, step, at) {
  const { theme, gain } = track;
  const eighth = 30 / theme.bpm;
  const bars = theme.chords.length;
  const bar = Math.floor(step / 8) % bars, beat = step % 8;
  const chord = theme.chords[bar];
  const when = at + (beat % 2 ? theme.swing * eighth : 0);
  const lift = theme.high ? 12 : 0;

  if (beat === 0) {
    chord.forEach((note, i) => {
      voice(theme.pad, midi(note + lift), when, eighth * 7.4, 0.05, gain, { attack: 0.5, release: 0.9, cutoff: 1400, detune: i % 2 ? 6 : -6 });
    });
    voice(theme.pad, midi(chord[0] + lift), when, eighth * 7.4, 0.02, echo, { attack: 0.6, release: 1, cutoff: 900 });
  }
  // Bass: roots on the strong beats, or a walking line through the chord.
  if (theme.walk) {
    if (beat % 2 === 0) {
      const walk = [chord[0], chord[1], chord[2], chord[1] + 1][beat / 2] - 12;
      voice('triangle', midi(walk), when, eighth * 1.6, 0.16, gain, { attack: 0.01, release: 0.12, cutoff: 700 });
    }
  } else if (beat === 0 || beat === 5) {
    voice('triangle', midi(chord[0] - 12), when, eighth * (beat ? 2.4 : 4), 0.15, gain, { attack: 0.02, release: 0.25, cutoff: 600 });
  }
  const note = theme.lead[step % theme.lead.length];
  if (note) {
    voice(theme.leadWave, midi(note + lift), when, eighth * 1.5, theme.leadWave === 'square' ? 0.035 : 0.075, gain, { attack: 0.015, release: 0.3, cutoff: 3200 });
    voice(theme.leadWave, midi(note + lift), when, eighth * 1.2, 0.03, echo, { attack: 0.02, release: 0.3, cutoff: 2400 });
  }
  switch (theme.drums) {
    case 'soft': if (beat % 4 === 2) noise(when, 0.05, 0.03, gain, 7000); break;
    case 'lofi':
      if (beat === 0 || beat === 5) kick(when, 0.3, gain);
      if (beat === 2 || beat === 6) noise(when, 0.12, 0.09, gain, 2500);
      noise(when, 0.03, 0.03, gain, 8000);
      break;
    case 'drive':
      if (beat % 4 === 0) kick(when, 0.3, gain);
      if (beat % 4 === 2) noise(when, 0.1, 0.07, gain, 3000);
      if (beat % 2) noise(when, 0.03, 0.035, gain, 9000);
      break;
    case 'swing':
      noise(when, beat % 2 ? 0.04 : 0.09, beat % 4 === 2 ? 0.07 : 0.04, gain, 6500);
      if (beat === 0) kick(when, 0.16, gain);
      break;
    default: break;
  }
}

// Air moving through the racks, with a low fan resonance. No pitched voices,
// rhythmic modulation or reverb send.
function startAmbient(track) {
  if (!ambientBuffer) ambientBuffer = whiteNoise(6);
  const src = ctx.createBufferSource(); src.buffer = ambientBuffer; src.loop = true;
  const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 520; low.Q.value = 0.7;
  const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 134; band.Q.value = 3;
  const nGain = ctx.createGain(); nGain.gain.value = 0.28;
  src.connect(low); src.connect(band); low.connect(nGain); band.connect(nGain); nGain.connect(track.gain);
  src.start();
  track.sources = [src];
}

function startTrack(id) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, ctx.currentTime);
  const ambient = THEMES[id].ambient;
  gain.gain.linearRampToValueAtTime(1, ctx.currentTime + (ambient ? 0.35 : 1.6));
  gain.connect(ambient ? sfxBus : musicBus);
  const track = { id, theme: THEMES[id], step: 0, nextAt: ctx.currentTime + 0.12, gain, sources: [] };
  if (track.theme.ambient) startAmbient(track);
  return track;
}

function schedule() {
  if (!ctx || ctx.state !== 'running') return;
  const target = paused ? null : wanted;
  if ((current?.id || null) !== target) {
    if (current) {
      const old = current.gain, sources = current.sources;
      old.gain.cancelScheduledValues(ctx.currentTime);
      old.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
      for (const source of sources) { try { source.stop(ctx.currentTime + 4); } catch { /* already stopped */ } }
      setTimeout(() => old.disconnect(), 4000);
    }
    current = target ? startTrack(target) : null;
  }
  if (!current || current.theme.ambient) return;
  // A background tab throttles timers; skip ahead instead of bunching notes.
  if (current.nextAt < ctx.currentTime - 0.3) current.nextAt = ctx.currentTime + 0.05;
  const eighth = 30 / current.theme.bpm;
  while (current.nextAt < ctx.currentTime + 0.25) {
    playStep(current, current.step, current.nextAt);
    current.step += 1;
    current.nextAt += eighth;
  }
}

// ---------------------------------------------------------------------------
// Sound effects: short synthesized cues on their own volume bus.
// ---------------------------------------------------------------------------
const lastPlayed = {};

export function sfx(name) {
  if (!ctx || ctx.state !== 'running' || prefs.muted || prefs.sfx <= 0 || (THEMES[wanted].ambient && name!=='storm')) return;
  const t = ctx.currentTime;
  if (lastPlayed[name] && t - lastPlayed[name] < 0.06) return;
  lastPlayed[name] = t;
  const out = sfxBus;
  const tone = (wave, note, at, length, level, opts) => voice(wave, midi(note), t + at, length, level, out, opts);
  switch (name) {
    case 'storm': tone('triangle',65,0,.38,.4);tone('triangle',72,.42,.5,.4);break;
    case 'heel':
      noise(t,.025,.09,out,2600);
      tone('triangle',71,0,.036,.11,{attack:.001,release:.035});
      tone('triangle',56,.035,.04,.07,{attack:.001,release:.04});
      break;
    case 'step': noise(t, 0.05, 0.05, out, 1800); break;
    case 'click': tone('square', 84, 0, 0.03, 0.05, { attack: 0.002, release: 0.03 }); break;
    case 'door':
      tone('triangle', 43, 0, 0.12, 0.3, { attack: 0.005, release: 0.2, cutoff: 500 });
      noise(t + 0.02, 0.14, 0.08, out, 900);
      break;
    case 'mail': tone('sine', 81, 0, 0.12, 0.16); tone('sine', 88, 0.11, 0.22, 0.16); break;
    case 'coin': tone('square', 88, 0, 0.05, 0.06); tone('square', 93, 0.06, 0.16, 0.06); break;
    case 'good': tone('triangle', 72, 0, 0.1, 0.14); tone('triangle', 76, 0.09, 0.1, 0.14); tone('triangle', 79, 0.18, 0.3, 0.14); break;
    case 'bad': tone('sawtooth', 50, 0, 0.18, 0.1, { cutoff: 700 }); tone('sawtooth', 46, 0.16, 0.36, 0.1, { cutoff: 600 }); break;
    case 'gavel':
      for (const at of [0, 0.22]) { voice('triangle', 150, t + at, 0.05, 0.4, out, { attack: 0.002, release: 0.12, cutoff: 900 }); noise(t + at, 0.05, 0.14, out, 1200); }
      break;
    case 'bell': tone('sine', 76, 0, 0.3, 0.2, { release: 0.6 }); tone('sine', 72, 0.34, 0.5, 0.2, { release: 0.9 }); break;
    case 'chat': tone('sine', 86, 0, 0.05, 0.08, { attack: 0.004, release: 0.08 }); break;
    case 'rake': noise(t, 0.22, 0.05, out, 3000); break;
    case 'chime': tone('sine', 84, 0, 0.5, 0.12, { release: 1.2 }); tone('sine', 91, 0.02, 0.5, 0.06, { release: 1.2 }); break;
    case 'disbar':
      for (let i = 0; i < 4; i++) tone('sawtooth', 57 - i * 4, i * 0.24, 0.3, 0.12, { cutoff: 800 });
      break;
    default: break;
  }
}
