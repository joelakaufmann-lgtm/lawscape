// A Web Audio mixer for the recorded Dome track and the synthesized room
// scores. The original street theme also covers unavailable media.
// Browsers only allow sound after a user gesture, so nothing starts until
// unlockAudio() runs from a click or key press.

import { prefs } from '../prefs.js';
import { BENCH_GREETINGS, US_BENCH } from '../data/court.js';
import { resolveScene } from './scene.js';
import { MERIDIAN, meridianPulse } from './meridian.js';
import { BOBBY } from './bobby.js';

let ctx = null;
let musicBus = null, ambienceBus = null, sfxBus = null;
let current = null;
let headphoneBookmark = null;
let finishFade = null;
const loops = new Map();
let scene = resolveScene('office');
let paused = false;      // the deposition table asks for silence
let recording = false;   // the arrival film and courtroom recording have their own audio
let greeting = null;

const midi = (note) => 440 * Math.pow(2, (note - 69) / 12);

// Chords are MIDI note lists; `lead` holds one melody note (or 0 for a rest)
// per eighth note, eight to the bar, looping over the whole progression.
const THEMES = {
  meridian: MERIDIAN,
  bobby: BOBBY,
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

let narration=false;
export function lowerScore(value){
  if(narration===value)return;
  narration=value;
  levels();
}
function levels() {
  if (!greetingsAllowed()) stopJusticeGreeting();
  if (!ctx) return;
  const t = ctx.currentTime;
  // Cut even queued notes, effects and delay tails at a silence boundary.
  function mix(bus, volume, fade) {
    if (recording || prefs.muted || !volume) bus.gain.setValueAtTime(0, t);
    else bus.gain.setTargetAtTime(volume, t, fade);
  }
  if (current?.direct) current.audio.volume = recording || prefs.muted || paused ? 0 : prefs.music * (narration ? .16 : .5);
  mix(musicBus, !paused && scene.music && prefs.music * (narration ? .16 : .5), 0.08);
  mix(ambienceBus, scene.ambience.length && prefs.ambience * 0.8, 0.03);
  mix(sfxBus, !scene.quiet && prefs.sfx * 0.8, 0.03);
}

export function setRecordingActive(value) { recording=value; levels(); }
export function gameVoicesAllowed(explicitPlayback=false) { return !recording && (explicitPlayback || !scene.quiet) && !prefs.muted && prefs.voices; }
export function audioScene() { return scene; }
export function roomWoofer(){
  if(!ctx || ctx.state!=='running' || current?.theme!==MERIDIAN || scene.source!=='room' ||
     prefs.muted || paused || recording || !prefs.music)return 0;
  return meridianPulse(current.step+(ctx.currentTime-current.nextAt)*MERIDIAN.bpm/30);
}

function greetingsAllowed() {
  return scene.justiceGreetings && !recording && !prefs.muted && prefs.voices && !globalThis.document?.hidden;
}

export function stopJusticeGreeting() {
  if (!greeting) return;
  greeting.pause();
  greeting = null;
}

// Only the nine fixed clips can play. The bubble text is a consistency check,
// never input to a speech engine or part of a file name.
export function playJusticeGreeting(justiceId, caption) {
  const member = US_BENCH.find(j => j.justiceId === justiceId);
  if (!member || caption !== BENCH_GREETINGS[member.surname] || !greetingsAllowed() || !globalThis.Audio) return false;
  stopJusticeGreeting();
  try {
    const clip = new Audio('assets/mars/justice-greetings/' + member.justiceId + '.mp3');
    greeting = clip;
    const release = () => { if (greeting === clip) greeting = null; };
    clip.onended = clip.onerror = release;
    // A walk may outlast the browser's activation window. The bubble offers
    // a direct play button even if this first attempt is blocked.
    clip.play().catch(release);
    return true;
  } catch {
    stopJusticeGreeting();
    return false;
  }
}

// Call after changing the browser mix.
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
    const bus = () => {
      const node = ctx.createGain();
      node.gain.value = 0;
      node.connect(out);
      return node;
    };
    musicBus = bus();
    ambienceBus = bus();
    sfxBus = bus();
    syncSources(scene);
    levels();
    setInterval(schedule, 60);
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return true;
}

// Re-evaluate on entry, device changes, guest updates and court phase changes.
export function setMusicZone(zoneId, options) {
  const previous = scene;
  scene = resolveScene(zoneId, options);
  if (ctx) syncSources(previous);
  levels();
  return scene;
}
export function setMusicPaused(on) { paused = !!on; levels(); }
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
  const { theme, gain, echo } = track;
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
function startFans(output) {
  if (!ambientBuffer) ambientBuffer = whiteNoise(6);
  const src = ctx.createBufferSource(); src.buffer = ambientBuffer; src.loop = true;
  const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 520; low.Q.value = 0.7;
  const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 134; band.Q.value = 3;
  const nGain = ctx.createGain(); nGain.gain.value = 0.28;
  src.connect(low); src.connect(band); low.connect(nGain); band.connect(nGain); nGain.connect(output);
  src.start();
  return src;
}

// A loop factory receives its own gain node and returns a stoppable source.
const AMBIENT_SOURCES = { fans: startFans };

function fadeIn(output, seconds) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(1, ctx.currentTime + seconds);
  gain.connect(output);
  return gain;
}

function startTrack(id) {
  if (id !== 'street' || typeof Audio === 'undefined') return synthTrack(id);
  const audio = new Audio('assets/mars/mars-mission.mp3');
  audio.loop = true;
  const gain = fadeIn(musicBus, 1.6);
  // Browsers block Web Audio access to local-file media. Native playback
  // still works when opening the standalone game directly from disk.
  const direct = location.protocol === 'file:';
  const source = direct ? null : ctx.createMediaElementSource(audio);
  source?.connect(gain);
  const track = {id, audio, gain, direct, stop() {
    audio.onerror = null;
    audio.pause();
    source?.disconnect();
    gain.disconnect();
  }};
  const fallback = () => {
    if (current !== track) return;
    track.stop();
    current = synthTrack(id);
  };
  audio.onerror = fallback;
  audio.play().catch(fallback);
  return track;
}

function synthTrack(id) {
  const theme = THEMES[id];
  const gain = fadeIn(musicBus, theme.sequencer ? .24 : 1.6);
  // Keep the existing echo inside the track so a previous room cannot
  // leak into a hearing or reappear when leaving a silent room.
  const echo = ctx.createGain(); echo.gain.value = 0.28;
  const delay = ctx.createDelay(1); delay.delayTime.value = theme.echoSeconds ?? 0.29;
  const feedback = ctx.createGain(); feedback.gain.value = 0.34;
  const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 2200;
  echo.connect(delay); delay.connect(tone); tone.connect(feedback); feedback.connect(delay); tone.connect(gain);
  const sequencer = theme.sequencer?.(ctx, gain, echo);
  return { id, theme, sequencer, step: 0, nextAt: ctx.currentTime + 0.12, gain, echo, feedback };
}

function syncSources(previous) {
  const crossingCourt = scene.court !== previous.court;
  if (scene.headphonesPaused && previous.source === 'headphones' && current) {
    headphoneBookmark = { id: current.id, step: current.step, time: current.audio?.currentTime };
  }
  // Holding the same selection keeps the same sequencer and playhead.
  if (crossingCourt || (current?.id ?? null) !== scene.music) {
    finishFade?.();
    if (current) {
      const {gain, feedback, stop, direct} = current;
      const disconnect = stop || (() => { feedback.disconnect(); gain.disconnect(); });
      // Cut sequenced rhythms and all scheduled hits at the door.
      if (crossingCourt || !scene.music || direct || current.sequencer) disconnect();
      else {
        gain.gain.cancelScheduledValues(ctx.currentTime);
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
        finishFade = () => { clearTimeout(timer); disconnect(); finishFade = null; };
        const timer = setTimeout(finishFade, 4000);
      }
    }
    current = scene.music && THEMES[scene.music] ? startTrack(scene.music) : null;
    if (current && scene.source === 'headphones' && headphoneBookmark?.id === current.id) {
      if (current.audio) current.audio.currentTime = headphoneBookmark.time || 0;
      else current.step = headphoneBookmark.step || 0;
    }
  }
  if (!scene.headphonesPaused) headphoneBookmark = null;
  for (const [id, loop] of loops) {
    if (scene.ambience.includes(id)) continue;
    loop.source.stop();
    loop.gain.disconnect();
    loops.delete(id);
  }
  for (const id of scene.ambience) {
    if (loops.has(id) || !AMBIENT_SOURCES[id]) continue;
    const gain = fadeIn(ambienceBus, 0.35);
    loops.set(id, { gain, source: AMBIENT_SOURCES[id](gain) });
  }
}

function schedule() {
  if (!ctx || ctx.state !== 'running') return;
  if (!current || current.audio || paused || recording) return;
  // A background tab throttles timers; skip ahead instead of bunching notes.
  if (current.nextAt < ctx.currentTime - 0.3) current.nextAt = ctx.currentTime + 0.05;
  const eighth = 30 / current.theme.bpm;
  while (current.nextAt < ctx.currentTime + 0.25) {
    if (current.sequencer) current.sequencer(current.step, current.nextAt);
    else playStep(current, current.step, current.nextAt);
    current.step += 1;
    current.nextAt += eighth;
  }
}

// ---------------------------------------------------------------------------
// Sound effects: short synthesized cues on their own volume bus.
// ---------------------------------------------------------------------------
const lastPlayed = {};

export function sfx(name) {
  if (!ctx || ctx.state !== 'running' || recording || prefs.muted || prefs.sfx <= 0) return;
  if (scene.effects !== 'all' && scene.effects !== name) return;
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
