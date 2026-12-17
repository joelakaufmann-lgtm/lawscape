// FirmRoom runs this inside one synchronous SQLite transaction. The only
// stored data is a hashed player/request pair and the two expiry boundaries.
import { firmSol } from '../js/day.js';
import { justiceZone, MARS_JUSTICES, courtRotation } from '../js/data/mars-court.js';

const DAY = 86400000;
export function canVisitJustice(conn, world, now, justiceId) {
  if(!conn?.joined || conn.ended || conn.hearing || !world?.epoch)return false;
  const clock=firmSol(world,now);
  if (conn.zone==='courtroom' && conn.recessAt>=clock.dawn && conn.recessAt<=now && MARS_JUSTICES.some(j=>j.justiceId===justiceId)) {
    const start=firmSol(world,conn.recessAt).minute;
    if (courtRotation(start)===courtRotation(clock.minute)) return true;
  }
  const zone=justiceZone(justiceId,clock.minute);
  return !!zone && conn.zone===zone;
}

export function installJusticeQuota(sql) {
  sql.exec(`CREATE TABLE IF NOT EXISTS justice_asks (
    owner TEXT NOT NULL, token TEXT NOT NULL, day INTEGER NOT NULL, until_ms INTEGER NOT NULL,
    PRIMARY KEY(owner, token))`);
}

function limit(value, fallback) {
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : fallback;
}

export function reserveJusticeQuota(sql, owner, token, now, env) {
  const day = Math.floor(now / DAY);
  const cap = limit(env.JUSTICES_DAILY_PER_PLAYER, 10);
  const total = limit(env.JUSTICES_DAILY_TOTAL, 100);
  const simultaneous = limit(env.JUSTICES_MAX_IN_FLIGHT, 3);
  // A reservation crossing UTC midnight still occupies a slot. Closed
  // entries from yesterday also suppress replay across the date boundary.
  sql.exec('DELETE FROM justice_asks WHERE day < ?', day - 1);
  const [usage] = sql.exec(`SELECT
    count(*) FILTER (WHERE owner=? AND token=?) AS duplicate,
    count(*) FILTER (WHERE owner=? AND day=?) AS player,
    count(*) FILTER (WHERE day=?) AS total,
    count(*) FILTER (WHERE owner=? AND until_ms>?) AS waiting,
    count(*) FILTER (WHERE until_ms>?) AS active
    FROM justice_asks`, owner, token, owner, day, day, owner, now, now).toArray();
  if (usage.duplicate) return { ok: false, code: 'duplicate' };
  if (usage.waiting || usage.active >= simultaneous) return { ok: false, code: 'busy' };
  if (usage.player >= cap || usage.total >= total) return { ok: false, code: 'quota' };
  sql.exec('INSERT INTO justice_asks VALUES (?, ?, ?, ?)', owner, token, day, now + 30000);
  return { ok: true, remaining: Math.min(cap - usage.player - 1, total - usage.total - 1) };
}
