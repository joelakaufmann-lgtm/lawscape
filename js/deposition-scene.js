// Deposition scene helpers: how a transcript becomes speech bubbles over the
// people at the conference table, and the short lines the dialogue box shows
// between turns. Pure, so the timing and wording can be tested in Node.

import { DEPO_NPC_FOR_WHO } from './deposition.js';
import { DEPOSITION_GOLD_PER_POINT, DEPOSITION_ETHICS_DAMAGE } from './data/work.js';

export const SPEECH_MAX_CHARS = 100; // what one bubble (170 px, three rows) holds

// Split a line into bubble-sized pieces at sentence ends, then clauses, then words.
export function splitSpeech(text, max = SPEECH_MAX_CHARS) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= max) return [clean];
  const pieces = [];
  let rest = clean;
  while (rest.length > max) {
    const window = rest.slice(0, max + 1);
    let cut = -1;
    for (const re of [/[.!?…]["”’)]?\s/g, /[;:,—]\s/g, /\s/g]) {
      let m; let last = -1;
      while ((m = re.exec(window))) {
        // Each page is also read aloud. Don't end one at "Mr." in the
        // middle of counsel's question about Mr. Penrose.
        if (/\b(?:Mr|Mrs|Ms|Dr|[ap]\.m)\.$/i.test(window.slice(0, m.index + 1))) continue;
        last = m.index + m[0].length;
      }
      if (last > max * 0.35) { cut = last; break; }
    }
    if (cut < 0) cut = max;
    pieces.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) pieces.push(rest);
  return pieces;
}

// How long a bubble stays up: reading time, bounded.
export function speechMs(text) {
  return Math.max(1800, Math.min(5500, 1000 + 32 * String(text ?? '').length));
}

// Transcript entries -> timed bubble lines. Notes are not spoken; `skip`
// drops entries already shown (the examiner's question that prompted a turn).
export function sceneFor(entries, { skip = 0 } = {}) {
  const lines = [];
  let at = 0;
  for (const entry of (entries || []).slice(skip)) {
    const npc = DEPO_NPC_FOR_WHO[entry.who];
    if (npc === undefined) continue;
    for (const text of splitSpeech(entry.text)) {
      lines.push({ who: entry.who, npc, text, delayMs: at });
      at += speechMs(text);
    }
  }
  return lines;
}
export function sceneDuration(lines) {
  return lines.reduce((end, line) => Math.max(end, line.delayMs + speechMs(line.text)), 0);
}

export function tallyLine(session) {
  const t = session.tally;
  return session.mode === 'defend'
    ? `${t.correct} caught · ${t.wrong} wrong · ${t.missed} missed · ${t.clean} let through`
    : `${t.clean} clean · ${t.drawn} objections drawn (${t.withdrawn} withdrawn, ${t.pressed} pressed, ${t.refused} refused)`;
}

// What a step was worth. `result` is the reducer's answer for one turn.
export function rewardLine(result) {
  if (result.earned > 0) return `+${result.earned} gold.`;
  if (result.dmg > 0) return `−${result.dmg} Ethics.`;
  if (!result.paid) return 'Practice · 0 gold · No Ethics loss.';
  return 'Nothing gained, nothing lost.';
}

export function introText(file, { defendDone = false, takeDone = false } = {}) {
  const caption = file.caption.replace(/\.$/, '');
  return caption+'. '+file.summary+' Earn '+DEPOSITION_GOLD_PER_POINT+' gold per correct call or clean question, including practice. Marking alone earns nothing. Mistakes cost '+DEPOSITION_ETHICS_DAMAGE+' Ethics on the first run of each side per day. Practice is penalty-free.';
}

// The seconds left on the objection clock, as the dialogue shows them.
export function clockLabel(remainingMs) {
  return `${Math.max(0, Math.ceil(remainingMs / 1000))} s`;
}

export function summaryText(session, summary, totals = { gold: 0, ethics: 0 }) {
  const money = (session.paid?'':'Practice · ')+'This run earned '+totals.gold+' gold and cost '+totals.ethics+' Ethics.';
  return `${summary.verdict} ${summary.lines.join(' ')} ${money}`;
}
