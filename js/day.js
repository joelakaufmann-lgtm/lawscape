// Wall-clock quotas and billable study use clock.js. The dome uses active play only.
export const DAWN = 360;
export const CUTOFF = 1560;
export const MINUTE_MS = 750;
export const DAY_MS = (CUTOFF - DAWN) * MINUTE_MS;
export const LATE_COST = 10;

export function newDay(day = 1, at = 0) {
  return { day, minute: DAWN, remainder: 0, at };
}
export function restoreDay(d) {
  if (!Number.isSafeInteger(d?.day) || d.day < 1 || !Number.isInteger(d.minute)
      || d.minute < DAWN || d.minute >= CUTOFF) return newDay();
  return { day:d.day, minute:d.minute, remainder:Number.isInteger(d.remainder) && d.remainder>=0 && d.remainder<MINUTE_MS ? d.remainder:0,
    at:Number.isFinite(d.at) && d.at>=0 ? d.at:0 };
}
export function elapsedDay(d) { return (d.minute - DAWN) * MINUTE_MS + d.remainder; }
export function timeAt(ms) { return DAWN + Math.floor(ms / MINUTE_MS); }
export function clockText(minute) {
  const h = Math.floor(minute / 60) % 24;
  return String(h % 12 || 12).padStart(2,'0') + ':' + Math.floor(minute % 60 / 10) + '0 ' + (h < 12 ? 'AM' : 'PM');
}
// Absolute positions make delayed checkpoints and duplicated tabs non-additive.
export function advanceDay(d, target, now, online) {
  const previous = elapsedDay(d);
  if (!Number.isSafeInteger(target) || target < 0 || target > DAY_MS) throw new Error('Invalid day checkpoint.');
  if (target <= previous) return previous;
  const budget = online ? Math.max(0,Math.min(30000, d.at ? now-d.at : 30000)) : DAY_MS;
  const accepted = Math.min(target, previous + budget);
  d.at = now;
  d.minute = timeAt(accepted);
  d.remainder = accepted % MINUTE_MS;
  return accepted;
}

// Renderer reads the local, interpolated day without writing to the account.
let minuteOfDay = DAWN;
export function showMinute(minute) { minuteOfDay = minute; }
export function viewMinute() { return minuteOfDay; }
export function dusk() { return Math.max(0,Math.min(1,(minuteOfDay - 1020)/150)); }
