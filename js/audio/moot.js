import { justiceReader, voiceHint } from './justice.js';
import { applyAudioPrefs, gameVoicesAllowed } from './music.js';
import { primeSpeech } from './voice.js';
import { prefs, setPref } from '../prefs.js';
import { mootSpeech } from '../data/live-moot.js';

// Each screen controls its own playback. Only the current public question
// reaches an audio player. A gallery member's arrival never restarts a line.
export function mootAudio(dialog) {
  const reader = justiceReader();
  const toggle = dialog.querySelector('[data-moot-voices]');
  const replay = dialog.querySelector('[data-moot-replay]');
  const message = dialog.querySelector('[data-moot-sound]');
  let track, line, token;
  let enabled = prefs.voices && !prefs.muted;
  function controls() {
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.textContent = enabled ? 'Voices on' : prefs.muted && !prefs.voices ? 'Unmute & enable voices'
      : prefs.muted ? 'Unmute game' : !prefs.voices ? 'Enable game voices' : 'Voices off';
    replay.hidden = !line || !enabled;
    replay.textContent = token ? 'Stop' : 'Replay';
  }
  function stop() {
    token = null;
    if (track) {
      track.onended = track.onerror = null;
      track.pause();
      track = null;
    }
    reader.stop();
    message.textContent = '';
    controls();
  }
  function play() {
    stop();
    if (!enabled || !line || document.hidden || !gameVoicesAllowed(true)) return;
    const current = token = {};
    const finish = status => {
      if (token !== current) return;
      stop();
      if (status === 'error') message.textContent = 'Audio unavailable. Try Replay or follow the captions.';
    };
    controls();
    if (line.file) {
      track = new Audio('assets/mars/rehearsal/recordings/' + line.file);
      track.onended = () => finish('ended');
      track.onerror = () => finish('error');
      track.play().catch(() => finish('error'));
    } else if (!reader.play(line.jid, line.text, finish, line.seat)) {
      finish('error');
      message.textContent = voiceHint() || message.textContent;
    }
  }
  toggle.onclick = () => {
    enabled = !enabled;
    if (!enabled) return stop();
    if (prefs.muted) setPref('muted', false);
    if (!prefs.voices) setPref('voices', true);
    applyAudioPrefs();
    primeSpeech();
    play();
  };
  replay.onclick = () => token ? stop() : play();
  function visibility() {
    if (document.hidden) stop();
  }
  document.addEventListener('visibilitychange', visibility);
  controls();
  return {
    question(state, clip, seat) {
      const text = mootSpeech(state);
      line = text ? {jid:state.step.jid, text, file:clip?.file, seat} : null;
      play();
    },
    get speaking() { return !!token; },
    close() {
      stop();
      document.removeEventListener('visibilitychange', visibility);
    },
  };
}
