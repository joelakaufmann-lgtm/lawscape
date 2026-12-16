import { speechMs } from '../deposition-scene.js';
import { hush, readSpeech } from './voice.js';

// Give a witness a moment to think. A page break halfway through a sentence
// is just a breath.
function pauseAfter(line, next) {
  if (next?.npc === line.npc) return /[.!?…]$/.test(line.text) ? 180 : 40;
  if (next?.npc === 'depo_witness') return 380;
  return 260;
}

export function tableVoice(npc, persona, text) {
  if (npc === 'depo_reporter') return { ...persona, rate: 0.98, pitch: 0.87 };
  if (npc === 'depo_counsel') return { ...persona, rate: text.startsWith('Objection') ? 1.04 : 0.99 };
  if (npc === 'depo_witness') return { ...persona, rate: 0.94 };
  return persona;
}

// The listener's own speech engine sets the pace. Wire delays still mark the
// start of a new turn. Continuation packets join the same speaker queue.
export function createDepositionAudio(bubbles, personaFor) {
  let active = null;

  function clear() {
    const turn = active;
    if (!turn) return;
    active = null;
    clearTimeout(turn.timer);
    if (bubbles.get(turn.key) === turn.bubble) bubbles.delete(turn.key);
    if (turn.speaking) hush();
  }

  function play(lines, speaker, done) {
    if (!lines.length) return done?.();
    if (lines[0].delayMs > 0 && active?.speaker === speaker) {
      active.lines.push(...lines);
      return;
    }
    clear();
    const turn = { lines: lines.slice(), speaker };
    active = turn;
    function next() {
      if (active !== turn) return;
      if (bubbles.get(turn.key) === turn.bubble) bubbles.delete(turn.key);
      const line = turn.lines.shift();
      if (!line) {
        active = null;
        done?.();
        return;
      }
      const started = performance.now();
      const hold = speechMs(line.text);
      turn.key = line.npc ? 'npc:' + line.npc : speaker;
      turn.bubble = { text: line.text, until: Infinity };
      bubbles.set(turn.key, turn.bubble);
      function advance(status) {
        if (active !== turn) return;
        turn.speaking = false;
        if (status === 'error' || status === 'canceled') turn.silent = true;
        const now = performance.now();
        const delay = status === 'ended' ? pauseAfter(line, turn.lines[0]) : Math.max(0, started + hold - now);
        turn.bubble.until = now + delay;
        turn.timer = setTimeout(next, delay);
      }
      // The player's choices are captions only. Mute, unavailable voices and
      // errors all retain the normal reading time, including mid-line mute.
      if (line.npc && !turn.silent) {
        turn.speaking = true;
        if (readSpeech(line.text, tableVoice(line.npc, personaFor(line.npc), line.text), { onDone: advance })) return;
      }
      advance();
    }
    next();
  }
  return { play, clear };
}
