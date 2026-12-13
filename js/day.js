// Solo uses active time. The firm shares a server epoch. Quotas and billable
// study use clock.js independently.
export const DAWN = 360;
// NASA Mars24 mean solar day, divided into 24 local hours.
export const SOL_MS = 88_775_244;
export const MINUTE_MS = SOL_MS / 1440;

export function newDay(day = 1, at = 0) {
  return { day, minute: DAWN, remainder: 0, at };
}
export function restoreDay(d, previousMinute=MINUTE_MS) {
  if (!Number.isSafeInteger(d?.day) || d.day < 1 || !Number.isInteger(d.minute)
      || d.minute < DAWN || d.minute >= DAWN+1440) return newDay();
  return { day:d.day, minute:d.minute, remainder:Number.isFinite(d.remainder) && d.remainder>=0 && d.remainder<previousMinute ? d.remainder*(MINUTE_MS/previousMinute):0,
    at:Number.isFinite(d.at) && d.at>=0 ? d.at:0 };
}
export function elapsedDay(d) { return (d.minute - DAWN) * MINUTE_MS + d.remainder; }
// A local minute is an exact number of microseconds. Comparing integer units
// keeps a saved minute boundary from rounding down to the preceding minute.
export function timeAt(ms) { return DAWN + Math.floor(Math.round(ms*1000)/(MINUTE_MS*1000)); }
export function clockText(minute) {
  const h = Math.floor(minute / 60) % 24;
  return String(h % 12 || 12) + ':' + String(minute % 60).padStart(2,'0') + ' ' + (h < 12 ? 'AM' : 'PM');
}
// Absolute positions make delayed checkpoints and duplicated tabs non-additive.
export function advanceDay(d, target, now, online) {
  const previous = elapsedDay(d);
  if (!Number.isSafeInteger(target) || target < 0 || target > SOL_MS) throw new Error('Invalid day checkpoint.');
  if (target <= previous) return previous;
  const budget = online ? Math.max(0,Math.min(30000, d.at ? now-d.at : 30000)) : SOL_MS;
  const accepted = Math.min(target, previous + budget);
  d.at = now;
  d.minute = timeAt(accepted);
  d.remainder = accepted - (d.minute - DAWN) * MINUTE_MS;
  return accepted;
}

// Renderer reads the local, interpolated day without writing to the account.
export function firmSol(world,now) {
  const total=Math.max(0,now-world.epoch), index=Math.floor(total/SOL_MS);
  const elapsed=total%SOL_MS, dawn=world.epoch+index*SOL_MS;
  return {day:world.firstDay+index, elapsed,dawn,minute:timeAt(elapsed),age:world.age+total};
}

// Weather follows the same local clock as the sky.
export function weatherAt(age) {
  const week=Math.floor(age/(7*SOL_MS));
  const start=(week*7+2+week%4)*SOL_MS+(110+(week*193+177)%470)*MINUTE_MS;
  const t=Math.round((age-start)/MINUTE_MS*1e6)/1e6;
  if(t<0||t>=60)return null;
  return {week,minutes:t,level:Math.min(1,t/10,(60-t)/12),
    label:t<10?'Dust storm approaching':t<48?'Dust storm · Streetlights on':'Dust clearing'};
}
let conditions=null,minuteOfDay=DAWN;
export function storm(){return conditions;}
export function showWeather(age){conditions=weatherAt(age);}
export function showMinute(minute) { minuteOfDay = minute; }
export function viewMinute() { return minuteOfDay; }
export function dusk() { return Math.max(conditions?.level||0,Math.min(1,Math.max(0,(minuteOfDay-1020)/150),(1800-minuteOfDay)/95)); }
