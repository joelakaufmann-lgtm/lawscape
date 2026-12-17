// Pure room logic for the shared firm floor. No Workers APIs here: every
// handler takes the room, a connection id and the clock, mutates the room and
// returns effect lists that the Durable Object adapter maps onto sockets:
//
//   { unicast: [{ cid, msg }], broadcast: [{ msg, except?: cid }], close: [{ cid, code, reason }] }
//
// Connections are keyed by `cid` (one per socket) and carry a `pid` (one per
// player, derived from the e-mail hash). A player who reconnects gets a new
// cid and the old socket is closed with 4002.

import {
  PROTOCOL_VERSION, LIMITS, CLOSE_CODES, validateClientMessage, composeStatusLabel, activityForStatus,
  assignedDesk,deskSeats, sanitizeName, UNITS, floorOfUnit,
} from '../js/online/protocol.js';
import { coldCall,discuss,CLASS_TURN_MS } from '../js/classroom.js';
import { allowsLQEntry } from '../js/data/legalquants.js';
import { ZONES } from '../js/world/zones.js';
import { GALLERY_SEATS, freeGallerySeat, HEARING_MS } from '../js/data/gallery.js';
import { CUSTODY_POS } from '../js/world/east.js';
import { DINING_SEATS, diningAction } from '../js/steakhouse.js';
import { walkable, validatePath, plausiblePositions, expectedPosition, near } from './movement.mjs';

const V = PROTOCOL_VERSION;
const SIT_RANGE = 2;
const VIOLATION_WINDOW_MS = 60_000;
const VIOLATIONS_BEFORE_CLOSE = 3;

// `units` is the apartment register: unit number -> { pid, name, at, home }.
// The adapter loads it from storage and saves it again when `fx.units` is set.
import { practiceMessage, leavePractice, sweepPractices, sendCourtFloor } from './mock-court.mjs';
import { debateMessage, leaveDebate } from './debate.mjs';
import { leaveMoot, mootError, mootMessage, mootView, sweepMoot } from './live-moot.mjs';

export function createRoom({ seq = 0, units = {} } = {}) {
  return { seq, conns: new Map(), units, moot: null };
}

function effects() { return { unicast: [], broadcast: [], close: [], units: false }; }

const REASSIGN_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

// Give `pid` an apartment: the one they already hold, else the lowest free
// unit, else the unit whose tenant has been away longest (30 days or more).
export function claimUnit(units, pid, name, now) {
  for (let unit = 1; unit <= UNITS; unit++) {
    if (units[unit]?.pid === pid) { units[unit] = { ...units[unit], name, at: now }; return unit; }
  }
  for (let unit = 1; unit <= UNITS; unit++) {
    if (!units[unit]) { units[unit] = { pid, name, at: now, home: null }; return unit; }
  }
  let oldest = 0;
  for (let unit = 1; unit <= UNITS; unit++) if (!oldest || units[unit].at < units[oldest].at) oldest = unit;
  if (oldest && now - units[oldest].at >= REASSIGN_AFTER_MS) { units[oldest] = { pid, name, at: now, home: null }; return oldest; }
  return 0;
}

const unitNames = (units) => Object.fromEntries(Object.entries(units).map(([unit, tenant]) => [unit, tenant.name]));
// The register changes rarely; it is sent as a plain notice (no room sequence).
function tellUnits(room, fx, except = null) {
  for (const conn of room.conns.values()) if (conn.cid !== except) fx.unicast.push({ cid: conn.cid, msg: { v: V, t: 'units', units: unitNames(room.units) } });
}
const sameRoom = (a, b) => a.zone === b.zone && (a.inst || 0) === (b.inst || 0) && !!a.poolRoom===!!b.poolRoom;

function merge(into, more) {
  into.unicast.push(...more.unicast);
  into.broadcast.push(...more.broadcast);
  into.close.push(...more.close);
  into.units = into.units || more.units;
  return into;
}

function nextSeq(room) { room.seq += 1; return room.seq; }

function broadcast(room, fx, msg, except) {
  const entry = { msg: { v: V, ...msg, seq: nextSeq(room) } };
  if (except) entry.except = except;
  fx.broadcast.push(entry);
}

function unicast(fx, cid, msg) { fx.unicast.push({ cid, msg: { v: V, ...msg } }); }
function error(fx, cid, code, detail) { unicast(fx, cid, { t: 'error', code, detail: detail ?? code }); }

function progressOf(conn) { return { streak: conn.streak, documentsReviewed: conn.documentsReviewed }; }

function labelFor(conn) {
  if (conn.mootRole === 'counsel') return 'Arguing at the lectern';
  if (conn.mootRole === 'watch') return 'Watching oral argument';
  if (conn.hearing) return 'Attending oral argument';
  const status = conn.status || { kind: 'idle' };
  if (conn.mansion && status.kind==='idle') return conn.poolRoom?'At the pool':'At Beach Front Villas';
  return composeStatusLabel(status.kind, { pack: status.pack, taskId: status.taskId, zone: conn.zone }, progressOf(conn));
}

export function playerView(conn, now = Date.now()) {
  const arrived = conn.path.length === 0 || (() => { const e = expectedPosition(conn, now); return e.x === conn.x && e.y === conn.y; })();
  return {
    ...(conn.mansion ? {mansion:true} : {}), ...(conn.poolRoom?{poolRoom:true}:{}), riding:!!conn.riding,pid: conn.pid, name: conn.name, zone: conn.zone, x: conn.x, y: conn.y, ...(conn.flair?.length?{flair:conn.flair}:{}),
    path: arrived ? [] : conn.path.map(([x, y]) => [x, y]),
    inst: conn.inst || 0, facing: conn.facing, activity: conn.activity, desk: conn.desk, label: conn.label, look: conn.look,
  };
}

export function desksOf(room) {
  const desks = {};
  for (const conn of room.conns.values()) {
    if (conn.desk) desks[conn.desk] = { pid: conn.pid, name: conn.name, since: conn.deskSince, label: conn.deskLabel || '' };
  }
  return desks;
}

function diningVisits(room) {
  return [...room.conns.values()].filter((conn) => conn.dinner).map((conn) => conn.dinner);
}

function leaveDinner(room, fx, conn) {
  if (!conn.dinner) return;
  conn.dinner = null;
  conn.activity = null;
  broadcast(room, fx, { t: 'dining', pid: conn.pid, visits: diningVisits(room) });
}

// A single performance belongs to the firm's courtroom. Keep the clock and
// assigned chair on the socket attachments so they survive worker hibernation.
function hearingOf(room,now) {
  const seats=[];
  for(const c of room.conns.values()) {
    if(c.zone==='courtroom' && c.hearing?.until>now) seats.push({pid:c.pid,...c.hearing});
  }
  return seats.length ? {now, startedAt:seats[0].until-HEARING_MS, seats} : null;
}

function updateHearing(room,fx,conn,now,start=false) {
  const active=hearingOf(room,now);
  if(conn.zone!=='courtroom' || conn.hearing?.until<=now) {
    if(!conn.hearing) return;
    delete conn.hearing;
    conn.activity=null;
  } else if(start || active) {
    // The server serializes simultaneous starts. An occupied row never moves
    // when a later visitor arrives, or when the original listener leaves.
    const until=active?.seats[0].until ?? now+HEARING_MS;
    const used=active?.seats.map(s=>s.seat) || [];
    for(const c of new Set([conn,...room.conns.values()])) {
      if(c.zone!=='courtroom' || !c.joined)continue;
      if(!c.hearing) {
        const seat=freeGallerySeat(used);
        if(seat<0)continue;
        used.push(seat);
        c.hearing={seat,enteredAt:now,until};
      }
      Object.assign(c,GALLERY_SEATS[c.hearing.seat],{activity:'sitting',path:[],pathFrom:null});
      refreshLabel(room,fx,c);
    }
  } else return;
  broadcast(room,fx,{t:'hearing',hearing:hearingOf(room,now)});
}

function finishHearing(room,fx,now) {
  let ended=false;
  for(const c of room.conns.values()) {
    if(!c.hearing || c.hearing.until>now)continue;
    delete c.hearing;
    c.activity=null;
    if(c.zone==='courtroom')Object.assign(c,ZONES.courtroom.spawn);
    refreshLabel(room,fx,c);
    ended=true;
  }
  if(ended)broadcast(room,fx,{t:'hearing',hearing:null});
}

function positionMoot(room, fx, conn, now, role, seat) {
  const seated = role === 'watch';
  const { x, y } = seated ? GALLERY_SEATS[seat] : role ? { x: 12, y: 6 } : ZONES.courtroom.spawn;
  if (role) conn.mootRole = role;
  else delete conn.mootRole;
  if (conn.zone !== 'courtroom') return;
  place(conn, 'courtroom', x, y, now);
  conn.activity = seated ? 'sitting' : null;
  conn.status = { kind: 'idle' };
  broadcast(room, fx, { t: 'chair', pid: conn.pid, zone: conn.zone, x, y, seated });
  refreshLabel(room, fx, conn);
}

export function snapshotFor(room, cid, now = Date.now()) {
  const me = room.conns.get(cid);
  return {
    v: V, t: 'snapshot', seq: room.seq,
    you: { pid: me?.pid ?? null, name: me?.name ?? 'Attorney', unit: me?.unit || 0, ...(me?.flair?.length?{flair:me.flair}:{}), ...(me?.suite ? {suite:me.suite} : {}) },
    units: unitNames(room.units),
    players: [...room.conns.values()].filter((conn) => conn.joined).map((conn) => playerView(conn, now)),
    desks: desksOf(room), dining: diningVisits(room), hearing:hearingOf(room,now),
    moot: mootView(room.moot, me),
  };
}

export function createConnection({ cid, pid, name, look = null, streak = 0, documentsReviewed = 0 }, now) {
  return {
    cid, pid, name: sanitizeName(name),
    streak: Number.isInteger(streak) ? streak : 0,
    documentsReviewed: Number.isInteger(documentsReviewed) ? documentsReviewed : 0,
    joined: false, zone: null, inst: 0, unit: 0, guestOf: 0, chatAt: [], sceneAt: [], x: 0, y: 0, path: [], pathFrom: null, pathAt: now, facing: 1,
    activity: null, desk: null, deskLabel: '', deskSince: 0, status: { kind: 'idle' }, label: '', look,
    lastAt: now, bucket: { tokens: LIMITS.burst, at: now }, violations: [],
  };
}

// A new socket for `pid`. Replaces any socket the same player already holds,
// refuses an eleventh distinct player, otherwise seats the connection and
// sends it a snapshot.
export function onConnect(room, info, now) {
  const fx = effects();
  sweepMoot(room, fx, now, positionMoot);
  const replaced = [...room.conns.values()].filter((conn) => conn.pid === info.pid);
  for (const old of replaced) {
    const left = onLeave(room, old.cid, 'replaced', now);
    // The new socket's snapshot already reflects the release; do not tell it about itself.
    for (const entry of left.broadcast) entry.except = info.cid;
    merge(fx, left);
    fx.close.push({ cid: old.cid, code: CLOSE_CODES.replaced, reason: 'replaced' });
  }
  const players = new Set([...room.conns.values()].map((conn) => conn.pid));
  if (players.size >= LIMITS.roomCapacity) {
    fx.close.push({ cid: info.cid, code: CLOSE_CODES.full, reason: 'full' });
    return fx;
  }
  const conn = createConnection(info, now);
  conn.table=info.table;conn.riding=!!info.riding;
  conn.teleport = info.teleport === true;
  conn.resumeZone=info.zone;
  conn.ownsActiveMansion=!!info.home?.atMansion;
  if(info.visited)conn.visited=[...info.visited];
  if(info.owner){conn.owner=info.owner;conn.flair=info.flair||[];}
  room.conns.set(conn.cid, conn);
  // Every attorney keeps one apartment in The Tudor; the register is persisted.
  const before = JSON.stringify(unitNames(room.units));
  conn.unit = claimUnit(room.units, conn.pid, conn.name, now);
  if (!conn.unit) {
    // Private overflow rooms are unique among active connections and have no bell.
    const taken=new Set([...room.conns.values()].map(other=>other.suite));
    conn.suite=101;
    while(taken.has(conn.suite)) conn.suite++;
  }
  if (conn.unit && info.home) room.units[conn.unit].home = info.home;
  fx.units = true;
  fx.unicast.push({ cid: conn.cid, msg: snapshotFor(room, conn.cid, now) });
  if (JSON.stringify(unitNames(room.units)) !== before) tellUnits(room, fx, conn.cid);
  return fx;
}

function releaseDesk(room, fx, conn) {
  if (!conn.desk) return;
  const deskId = conn.desk;
  conn.desk = null;
  conn.deskSince = 0;
  if (conn.activity === 'sitting') conn.activity = null;
  broadcast(room, fx, { t: 'desk', deskId, pid: null, name: null });
}

export function onLeave(room, cid, reason = 'left', now = Date.now()) {
  const fx = effects();
  const conn = room.conns.get(cid);
  if (!conn) {
    // A closing hibernated socket may already be missing from getWebSockets().
    sweepMoot(room, fx, now, positionMoot);
    return fx;
  }
  leaveDinner(room, fx, conn);
  releaseDesk(room, fx, conn);
  leaveClass(room,fx,conn,now);
  leavePractice(room,fx,conn,now,true);
  leaveDebate(room, fx, conn);
  leaveMoot(room, fx, conn, now, positionMoot);
  room.conns.delete(cid);
  showGuestsOut(room, fx, conn, now);
  if (conn.joined) broadcast(room, fx, { t: 'left', pid: conn.pid, reason });
  if (conn.hearing) broadcast(room,fx,{t:'hearing',hearing:hearingOf(room,now)});
  void now;
  return fx;
}

function takeToken(conn, now) {
  const bucket = conn.bucket;
  const elapsed = Math.max(0, now - bucket.at) / 1000;
  bucket.tokens = Math.min(LIMITS.burst, bucket.tokens + elapsed * LIMITS.messagesPerSecond);
  bucket.at = now;
  if (bucket.tokens < 1) return false;
  bucket.tokens -= 1;
  return true;
}

function byteLength(text) {
  return typeof TextEncoder === 'function' ? new TextEncoder().encode(text).length : Buffer.byteLength(text);
}

export function onMessage(room, cid, raw, now) {
  const fx = effects();
  const conn = room.conns.get(cid);
  if (!conn) return fx;
  conn.lastAt = now;
  finishHearing(room,fx,now);
  sweepMoot(room, fx, now, positionMoot);

  if (typeof raw !== 'string' && !(raw && typeof raw === 'object')) { error(fx, cid, 'bad_message', 'text frames only'); return fx; }
  const bytes = typeof raw === 'string' ? byteLength(raw) : 0;
  if (bytes > LIMITS.mootBytes) { error(fx, cid, 'bad_message', 'message too large'); return fx; }

  if (!takeToken(conn, now)) {
    conn.violations = conn.violations.filter((at) => now - at < VIOLATION_WINDOW_MS);
    conn.violations.push(now);
    if (conn.violations.length >= VIOLATIONS_BEFORE_CLOSE) {
      merge(fx, onLeave(room, cid, 'abuse', now));
      fx.close.push({ cid, code: CLOSE_CODES.abuse, reason: 'rate limit' });
    } else {
      error(fx, cid, 'rate', 'slow down');
    }
    return fx;
  }

  let parsed = raw;
  if (typeof raw === 'string') {
    try { parsed = JSON.parse(raw); } catch { error(fx, cid, 'bad_message', 'invalid JSON'); return fx; }
  }
  if (bytes > LIMITS.messageBytes && parsed?.t !== 'moot') { error(fx, cid, 'bad_message', 'message too large'); return fx; }
  const checked = validateClientMessage(parsed);
  if (!checked.ok && parsed?.t === 'moot') return mootError(fx, conn, 'Check your case settings or enter a response of up to ' + LIMITS.mootChars + ' characters.');
  if (!checked.ok) { error(fx, cid, checked.code, `rejected ${typeof parsed?.t === 'string' ? parsed.t : 'message'}`); return fx; }
  const msg = checked.msg;
  if (msg.t === 'zone' || msg.t === 'join') {
    if (conn.ended) {
      Object.assign(msg, {zone:'jail',inst:0,...CUSTODY_POS});
    } else if (msg.zone === 'jail' && !walkable('jail',msg.x,msg.y)) {
      error(fx,cid,'locked','Use the jail visiting area.');
      return fx;
    }
  }

  if (conn.mootRole && ['move','sit','chair','stand','status'].includes(msg.t)) return fx;
  switch (msg.t) {
    case 'recess':
      // Personal override on this socket only. A visitor cannot interrupt a hearing.
      if (!conn.joined || conn.ended || conn.zone!=='courtroom' || conn.hearing || room.moot) return fx;
      if (msg.active) conn.recessAt=now;
      else delete conn.recessAt;
      return fx;
    case 'moot':
      if (msg.op === 'start' && room.practices?.courtroom) sweepPractices(room, fx, now);
      return mootMessage(room, fx, conn, msg, now, positionMoot);
    case 'debate': return debateMessage(room, fx, conn, msg);
    case 'practice':
      if (room.moot && conn.zone === 'courtroom') {
        unicast(fx, cid, { t: 'practice', zone: conn.zone, error: 'A live oral argument is in progress. Watch from the gallery.' });
        return fx;
      }
      return practiceMessage(room,fx,conn,msg,now);
    case 'ping': unicast(fx, cid, { t: 'pong' }); return fx;
    case 'resync': fx.unicast.push({ cid, msg: snapshotFor(room, cid, now) }); return fx;
    case 'join': return conn.joined ? changeZone(room, fx, conn, msg, now) : join(room, fx, conn, msg, now);
    case 'zone': return conn.joined ? changeZone(room, fx, conn, msg, now) : notJoined(fx, cid);
    case 'move': return conn.joined ? move(room, fx, conn, msg, now) : notJoined(fx, cid);
    case 'sit': return conn.joined ? sit(room, fx, conn, msg, now) : notJoined(fx, cid);
    case 'dining': return conn.joined ? dine(room, fx, conn, msg, now) : notJoined(fx, cid);
    case 'chair':return conn.joined?takeChair(room,fx,conn,msg,now):notJoined(fx,cid);
    case 'student':return conn.joined?takeSeat(room,fx,conn,msg,now):notJoined(fx,cid);
    case 'stand': return conn.joined ? stand(room, fx, conn,now) : notJoined(fx, cid);
    case 'chat': return conn.joined ? chat(room, fx, conn, msg, now) : notJoined(fx, cid);
    case 'scene': return conn.joined ? scene(room, fx, conn, msg, now) : notJoined(fx, cid);
    case 'ring': return conn.joined ? ring(room, fx, conn, msg) : notJoined(fx, cid);
    case 'admit': return conn.joined ? admit(room, fx, conn, msg) : notJoined(fx, cid);
    case 'status': return setStatus(room, fx, conn, msg);
    case 'look': return setLook(room, fx, conn, msg);
    default: error(fx, cid, 'bad_message'); return fx;
  }
}

function notJoined(fx, cid) { error(fx, cid, 'not_joined', 'send join first'); return fx; }

function place(conn, zone, x, y, now, inst = 0, poolRoom = false) {
  if(conn.chair){delete conn.chair;conn.activity=null;}
  if(zone!=='conference_room')conn.table=null;
  conn.mansion = zone==='apartment' && (conn.guestOf===inst ? conn.hostMansion : conn.ownsActiveMansion);
  conn.poolRoom = !!conn.mansion && poolRoom;
  if(zone!=='courtroom')delete conn.recessAt;
  conn.zone = zone; conn.inst = inst; conn.x = x; conn.y = y;
  conn.path = []; conn.pathFrom = null; conn.pathAt = now;
}

const isHome = (conn) => conn.joined && conn.zone === 'apartment' && conn.unit > 0 && conn.inst === conn.unit;
const hostOf = (room, unit) => [...room.conns.values()].find((conn) => conn.unit === unit && isHome(conn)) || null;

// An apartment door opens for its tenant, and for a guest the tenant has let
// in while the tenant is still at home.
function mayEnter(room, conn, msg) {
  if (msg.zone !== 'apartment') return true;
  if(msg.poolRoom && !(conn.guestOf===msg.inst ? conn.hostMansion : conn.ownsActiveMansion))return false;
  if (msg.inst>=101) return !conn.unit && conn.suite===msg.inst;
  if (conn.unit === msg.inst) return true;
  return conn.guestOf === msg.inst && !!hostOf(room, msg.inst);
}

// When the tenant steps out (or disconnects), visitors are shown to the hallway.
function showGuestsOut(room, fx, host, now) {
  if (!host.unit) return;
  const spot = ZONES.hallway.spawn, floor = floorOfUnit(host.unit);
  for (const guest of room.conns.values()) {
    if (guest.cid === host.cid) continue;
    if (guest.guestOf === host.unit) guest.guestOf = 0;
    if (!guest.joined || guest.zone !== 'apartment' || guest.inst !== host.unit) continue;
    place(guest, 'hallway', spot.x, spot.y, now, floor);
    guest.activity = null;
    broadcast(room, fx, { t: 'zone', pid: guest.pid, zone: 'hallway', inst: floor, x: spot.x, y: spot.y });
    unicast(fx, guest.cid, { t: 'evict', zone: 'hallway', inst: floor, x: spot.x, y: spot.y, host: host.name });
    refreshLabel(room, fx, guest);
  }
}

function join(room, fx, conn, msg, now) {
  if(!allowsLQEntry(conn.resumeZone,msg.zone,{resume:true})){
    error(fx,conn.cid,'locked','Use the elevator in the LQ HQ lobby.');return fx;
  }
  if(conn.visited&&!conn.visited.includes(msg.zone)&&!((conn.first||conn.guestOf)&&msg.zone==='apartment')&&!(msg.zone==='jail'&&conn.ended)){
    error(fx,conn.cid,'locked','Visit this location through the entrance first.');return fx;
  }
  if (!mayEnter(room, conn, msg)) { error(fx, conn.cid, 'locked', 'that apartment is not yours'); return fx; }
  place(conn, msg.zone, msg.x, msg.y, now, msg.inst, msg.poolRoom);
  conn.joined = true; sendTables(room,fx,conn);conn.facing = 1; conn.activity = null; conn.desk = null;
  conn.status = { kind: 'idle' };
  conn.label = labelFor(conn);
  broadcast(room, fx, { t: 'joined', p: playerView(conn, now) }, conn.cid);
  if(conn.zone==='courtroom') updateHearing(room,fx,conn,now);
  sendCourtFloor(room,fx,conn);
  return fx;
}

function changeZone(room, fx, conn, msg, now) {
  if(!allowsLQEntry(conn.zone,msg.zone,{teleport:conn.teleport})){
    error(fx,conn.cid,'locked','Use the elevator in the LQ HQ lobby.');return fx;
  }
  if(conn.visited&&!conn.visited.includes(msg.zone)&&!((conn.first||conn.guestOf)&&msg.zone==='apartment')&&!(msg.zone==='jail'&&conn.ended)){
    error(fx,conn.cid,'locked','Visit this location through the entrance first.');return fx;
  }
  if (!mayEnter(room, conn, msg)) { error(fx, conn.cid, 'locked', 'that apartment is not yours'); return fx; }
  if (conn.mootRole && conn.zone === msg.zone) return fx;
  leaveMoot(room, fx, conn, now, positionMoot);
  releaseDesk(room, fx, conn);
  leaveDinner(room, fx, conn);
  leaveClass(room,fx,conn,now);
  if(conn.zone!==msg.zone||msg.hearing)leavePractice(room,fx,conn,now);
  if (conn.zone !== msg.zone) leaveDebate(room, fx, conn);
  const wasHome = isHome(conn);
  const requested = msg.hearing && conn.zone === 'great_hall' && msg.zone === 'courtroom';
  if (requested && room.moot) mootError(fx, conn, 'A live oral argument is in progress. Watch from the gallery.');
  const start = requested && !room.moot;
  place(conn, msg.zone, msg.x, msg.y, now, msg.inst, msg.poolRoom);
  sendTables(room,fx,conn);
  if (wasHome && !isHome(conn)) showGuestsOut(room, fx, conn, now);
  if (!(conn.zone === 'apartment' && conn.inst === conn.guestOf)) conn.guestOf = 0;
  broadcast(room, fx, { t: 'zone', pid: conn.pid, zone: conn.zone, inst: conn.inst, x: conn.x, y: conn.y, ...(conn.mansion ? {mansion:true} : {}), ...(conn.poolRoom?{poolRoom:true}:{}) });
  if(conn.hearing || conn.zone==='courtroom')updateHearing(room,fx,conn,now,start);
  sendCourtFloor(room,fx,conn);
  refreshLabel(room, fx, conn);
  return fx;
}

// Idle labels name the room, so a zone change (or trusted progress update)
// may change the label without any status message from the client.
function refreshLabel(room, fx, conn) {
  const label = labelFor(conn);
  if (label === conn.label) return;
  conn.label = label;
  if (conn.joined) broadcast(room, fx, { t: 'status', pid: conn.pid, label: conn.label, activity: conn.activity });
}

function move(room, fx, conn, msg, now) {
  if(conn.hearing)return fx;
  const checked = validatePath(conn.zone, conn.chair || plausiblePositions(conn, now), msg.path);
  if (!checked.ok) { error(fx, conn.cid, checked.code, checked.detail); return fx; }
  leaveClass(room,fx,conn,now);
  leaveChair(room,fx,conn,now);
  const from = expectedPosition(conn, now);
  conn.pathFrom = [from.x, from.y];
  conn.path = msg.path.map(([x, y]) => [x, y]);
  conn.pathAt = now;
  const last = conn.path.at(-1);
  conn.x = last[0]; conn.y = last[1];
  const first = conn.path[0];
  const sdx = (first[0] - from.x) - (first[1] - from.y);
  if (sdx !== 0) conn.facing = sdx > 0 ? 1 : -1;
  if (conn.desk) releaseDesk(room, fx, conn);
  leaveDinner(room, fx, conn);
  if (conn.activity === 'sitting') conn.activity = null;
  broadcast(room, fx, { t: 'moved', pid: conn.pid, path: conn.path, at: now }, conn.cid);
  return fx;
}

function dine(room, fx, conn, msg, now) {
  if (conn.zone !== 'steakhouse') { error(fx, conn.cid, 'dining', 'Visit Mothership Cafe to dine.'); return fx; }
  if (msg.action === 'leave') { leaveDinner(room, fx, conn); return fx; }
  const booth = DINING_SEATS.find((entry) => entry.id === msg.table);
  if (msg.action === 'sit' && !near(expectedPosition(conn, now), booth.seat, 2)) {
    error(fx, conn.cid, 'dining', 'Walk up to the booth to sit down.'); return fx;
  }
  try {
    conn.dinner = diningAction(diningVisits(room), conn.pid, msg.table, msg.action, now, msg.meal);
  } catch (err) { error(fx, conn.cid, 'dining', err.message); return fx; }
  if (msg.action === 'sit') {
    place(conn, 'steakhouse', booth.seat.x, booth.seat.y, now);
    conn.activity = 'sitting';
  }
  broadcast(room, fx, { t: 'dining', pid: conn.pid, visits: diningVisits(room) });
  return fx;
}

function sit(room, fx, conn, msg, now) {
  const seat = deskSeats()[msg.desk];
  if (conn.zone !== 'associates' || !seat) { error(fx, conn.cid, 'bad_desk', 'not on the Associates’ Floor'); return fx; }
  if(conn.unit&&assignedDesk(conn.unit)!==msg.desk||!conn.unit&&msg.desk!=='S'+(conn.suite-100)){
    error(fx,conn.cid,'desk_taken','Use your assigned workstation.');return fx;
  }
  const holder = [...room.conns.values()].find((other) => other.desk === msg.desk);
  if (holder && holder.cid !== conn.cid) { error(fx, conn.cid, 'desk_taken', `desk ${msg.desk} is taken`); return fx; }
  if (!near(expectedPosition(conn, now), seat, SIT_RANGE)) { error(fx, conn.cid, 'bad_desk', 'too far from the desk'); return fx; }
  if (conn.desk && conn.desk !== msg.desk) releaseDesk(room, fx, conn);
  conn.desk = msg.desk;
  conn.deskLabel = msg.label || '';
  conn.deskSince = now;
  conn.x = seat.x; conn.y = seat.y; conn.path = []; conn.pathFrom = null; conn.pathAt = now;
  conn.activity = 'sitting';
  broadcast(room, fx, { t: 'desk', deskId: msg.desk, pid: conn.pid, name: conn.name, label: conn.deskLabel });
  return fx;
}

// Keep each seat exclusive. The room owns both the seat and the walkable
// tile where its occupant will stand, including the two-tile barber bench.
function takeChair(room,fx,c,{x,y},now){
  const seat=ZONES[c.zone].props.find(p=>p.interact?.action==='sit'&&p.x===x&&p.y===y);
  if(!seat||c.chair||!near(expectedPosition(c,now),seat.interact.standAt,SIT_RANGE)){
    error(fx,c.cid,'chair','Walk up to the seat first.');
    return fx;
  }
  if([...room.conns.values()].some(p=>p.chair&&p.zone===c.zone&&p.x===x&&p.y===y)){
    error(fx,c.cid,'chair','Someone has already taken this seat.');
    return fx;
  }
  place(c,c.zone,x,y,now);
  c.chair={...seat.interact.standAt};
  c.activity='sitting';
  broadcast(room,fx,{t:'chair',pid:c.pid,zone:c.zone,x,y,seated:true});
  return fx;
}

function leaveChair(room,fx,c,now){
  if(!c.chair)return;
  const {x,y}=c.chair;
  place(c,c.zone,x,y,now);
  broadcast(room,fx,{t:'chair',pid:c.pid,zone:c.zone,x,y,seated:false});
}

function stand(room, fx, conn,now) {
  leaveChair(room,fx,conn,now);
  leaveClass(room,fx,conn,now);
  releaseDesk(room, fx, conn);
  conn.activity = null;
  return fx;
}

// Chat reaches only the people in the same room (zone and instance), the
// sender included. Nothing is stored. Too many lines too fast are dropped
// with a notice rather than counted as abuse.
function chat(room, fx, conn, msg, now) {
  conn.chatAt = (conn.chatAt || []).filter((at) => now - at < LIMITS.chatWindowMs);
  if (conn.chatAt.length >= LIMITS.chatPerWindow) { error(fx, conn.cid, 'chat_rate', 'chatting too fast'); return fx; }
  conn.chatAt.push(now);
  for (const other of room.conns.values()) {
    if (other.joined && sameRoom(other, conn)) unicast(fx, other.cid, { t: 'chat', pid: conn.pid, name: conn.name, text: msg.text, at: now });
  }
  if(conn.student?.until){
    const turn=conn.student;
    if(now>=turn.until)rotate(room,fx,conn,turn.index+1,now,'Time. Let’s hear another voice.');
    else{
      const {next,reply}=discuss(turn.index,msg.text);
      if(next===turn.index)professor(room,fx,reply);
      else rotate(room,fx,conn,next,now,reply);
    }
  }
  return fx;
}

// A scripted scene (a deposition at the conference table): timed lines spoken
// by the sender or by NPCs that exist in the sender's room. Everyone else in
// the room sees the bubbles; the sender renders its own copy locally.
function scene(room, fx, conn, msg, now) {
  const ids = new Set((ZONES[conn.zone]?.npcs || []).map((npc) => npc.id));
  if (msg.lines.some((line) => line.npc && !ids.has(line.npc))) { error(fx, conn.cid, 'bad_message', 'no such character in this room'); return fx; }
  conn.sceneAt = (conn.sceneAt || []).filter((at) => now - at < LIMITS.sceneWindowMs);
  if (conn.sceneAt.length >= LIMITS.scenePerWindow) { error(fx, conn.cid, 'scene_rate', 'too many scene lines'); return fx; }
  conn.sceneAt.push(now);
  for (const other of room.conns.values()) {
    if (other.cid !== conn.cid && other.joined && sameRoom(other, conn)) unicast(fx, other.cid, { t: 'scene', pid: conn.pid, lines: msg.lines, at: now });
  }
  return fx;
}

// Doorbell: ring from the hallway outside; the tenant, if home, is asked.
function ring(room, fx, conn, msg) {
  if (conn.zone !== 'hallway' || conn.inst !== floorOfUnit(msg.unit)) { error(fx, conn.cid, 'bad_zone', 'ring from the hallway outside'); return fx; }
  const host = hostOf(room, msg.unit);
  if (!host || host.pid === conn.pid) { unicast(fx, conn.cid, { t: 'rung', unit: msg.unit, home: false }); return fx; }
  unicast(fx, host.cid, { t: 'ring', pid: conn.pid, name: conn.name });
  unicast(fx, conn.cid, { t: 'rung', unit: msg.unit, home: true });
  return fx;
}

function admit(room, fx, conn, msg) {
  if (!isHome(conn)) { error(fx, conn.cid, 'not_home', 'answer the door from your apartment'); return fx; }
  const guest = [...room.conns.values()].find((other) => other.pid === msg.pid && other.joined);
  if (!guest || guest.zone !== 'hallway' || guest.inst !== floorOfUnit(conn.unit)) return fx;
  if (msg.ok) { guest.guestOf = conn.unit; guest.hostMansion = !!conn.mansion; }
  unicast(fx, guest.cid, { t: 'admitted', unit: conn.unit, ok: !!msg.ok, host: conn.name, home: msg.ok ? room.units[conn.unit]?.home || { upgrades: [], pet: null } : null });
  return fx;
}

function setStatus(room, fx, conn, msg) {
  conn.status = { kind: msg.kind, pack: msg.pack, taskId: msg.taskId };
  conn.label = labelFor(conn);
  conn.activity = conn.hearing||conn.dinner||conn.student||conn.chair ? 'sitting' : activityForStatus(msg.kind, !!conn.desk);
  if (conn.joined) broadcast(room, fx, { t: 'status', pid: conn.pid, label: conn.label, activity: conn.activity });
  return fx;
}

function setLook(room, fx, conn, msg) {
  // The account supplies both the initial outfit and subsequent wardrobe changes.
  // Ignore stale client echoes on a character-backed connection.
  if (conn.visited && conn.look) return fx;
  conn.look = { ...msg.appearance, equipped: msg.equipped };
  if (conn.joined) broadcast(room, fx, { t: 'look', pid: conn.pid, look: conn.look });
  return fx;
}

// Trusted numbers from the account service (never from the client).
export function onProgress(room, pid, { name, streak, documentsReviewed, home,visited,riding,teleport,run,table,look } = {}) {
  const fx = effects();
  for (const [unit, tenant] of Object.entries(room.units)) {
    if (tenant.pid !== pid) continue;
    if (home && typeof home === 'object' && JSON.stringify(home) !== JSON.stringify(tenant.home)) {
      tenant.home = home;
      fx.units = true;
      for (const guest of room.conns.values()) {
        if (guest.guestOf === Number(unit)) unicast(fx, guest.cid, { t: 'home', unit: Number(unit), home });
      }
    }
    if (typeof name === 'string' && sanitizeName(name) !== tenant.name) {
      tenant.name = sanitizeName(name); fx.units = true;
      tellUnits(room, fx);
    }
  }
  for (const conn of room.conns.values()) {
    if (conn.pid !== pid) continue;
    if (home) conn.ownsActiveMansion = !!home.atMansion;
    if (look && JSON.stringify(look) !== JSON.stringify(conn.look)) {
      conn.look = look;
      if (conn.joined) broadcast(room, fx, {t:'look',pid,look});
    }
    if(visited)conn.visited=visited;
    if(typeof teleport === 'boolean') conn.teleport = teleport;
    if(run){
      conn.ended=run.ended;
      if(conn.ended&&conn.joined&&(conn.zone!=='jail'||conn.x!==CUSTODY_POS.x||conn.y!==CUSTODY_POS.y)){
        leaveMoot(room, fx, conn, Date.now(), positionMoot);
        leaveDebate(room, fx, conn);
        releaseDesk(room,fx,conn);leaveClass(room,fx,conn,Date.now());
        leaveDinner(room,fx,conn);showGuestsOut(room,fx,conn,Date.now());
        place(conn,'jail',CUSTODY_POS.x,CUSTODY_POS.y,Date.now());conn.activity=null;conn.guestOf=0;
        broadcast(room,fx,{t:'zone',pid:conn.pid,zone:'jail',inst:0,...CUSTODY_POS});
      }
    }
    if(table!==undefined&&JSON.stringify(conn.table)!==JSON.stringify(table)){
      conn.table=table;
      if(conn.zone==='conference_room')for(const other of room.conns.values())
        if(other!==conn&&other.zone===conn.zone)unicast(fx,other.cid,{t:'table',pid,table});
    }
    if(typeof riding==='boolean'&&riding!==conn.riding){
      conn.riding=riding;broadcast(room,fx,{t:'board',pid,riding});
    }
    if (typeof name === 'string') conn.name = sanitizeName(name);
    if (Number.isInteger(streak)) conn.streak = streak;
    if (Number.isInteger(documentsReviewed)) conn.documentsReviewed = documentsReviewed;
    refreshLabel(room, fx, conn);
    if (conn.desk) broadcast(room, fx, { t: 'desk', deskId: conn.desk, pid: conn.pid, name: conn.name, label: conn.deskLabel || '' });
  }
  return fx;
}

// Close everyone who has been silent longer than the idle limit. `lastSeen`
// lets the adapter fold in the runtime's auto-response (ping) timestamps.
export function sweepIdle(room, now, lastSeen = (conn) => conn.lastAt) {
  const fx = effects();
  sweepPractices(room,fx,now);
  finishHearing(room,fx,now);
  sweepMoot(room, fx, now, positionMoot);
  const called=students(room).find(c=>c.student.until&&c.student.until<=now);
  if(called)rotate(room,fx,called,called.student.index+1,now,'Time. Next question.');
  for (const conn of [...room.conns.values()]) {
    if (now - lastSeen(conn) <= LIMITS.idleMs) continue;
    merge(fx, onLeave(room, conn.cid, 'idle', now));
    fx.close.push({ cid: conn.cid, code: CLOSE_CODES.idle, reason: 'idle' });
  }
  return fx;
}

function students(room){
  return [...room.conns.values()].filter(c=>c.student).sort((a,b)=>a.student.order-b.student.order);
}
function classroom(room,fx,msg){
  for(const other of room.conns.values())if(other.zone==='law_school')unicast(fx,other.cid,msg);
}
function professor(room,fx,text,lesson){
  classroom(room,fx,{t:'chat',pid:'npc:claus',name:'Professor Jev',text,lesson});
}
function rotate(room,fx,prev,index,now,reply=''){
  if(prev?.student){
    prev.student.until=0;
    prev.student.order=1+Math.max(...students(room).map(c=>c.student.order));
  }
  const next=students(room)[0];
  if(!next)return;
  Object.assign(next.student,{index,until:now+CLASS_TURN_MS});
  professor(room,fx,[reply,coldCall(next.name,index)].filter(Boolean).join(' '),index);
}
function takeSeat(room,fx,c,{x,y},now){
  if(c.zone!=='law_school'||c.student||!near(expectedPosition(c,now),{x,y:y+1},2)){
    error(fx,c.cid,'bad_move','Walk to a free bench first.');return fx;
  }
  const seated=students(room);
  if(seated.some(s=>s.x===x&&s.y===y)){error(fx,c.cid,'desk_taken','Someone is already sitting there.');return fx;}
  c.student={order:(seated.at(-1)?.student.order||0)+1};
  Object.assign(c,{x,y,path:[],pathFrom:null,activity:'sitting'});
  classroom(room,fx,{t:'student',pid:c.pid,x,y,seated:true});
  if(!seated.length)rotate(room,fx,null,0,now,'The missing mugs. Widget promised to ship by carrier from Earth.');
  else{
    const next=seated[0];
    unicast(fx,c.cid,{t:'chat',pid:'npc:claus',name:'Professor Jev',text:coldCall(next.name,next.student.index),lesson:next.student.index});
  }
  return fx;
}
function leaveClass(room,fx,c,now){
  if(!c.student)return;
  const turn=c.student;
  delete c.student;c.activity=null;c.y++;
  classroom(room,fx,{t:'student',pid:c.pid,seated:false,x:c.x,y:c.y});
  if(turn.until)rotate(room,fx,null,turn.index+1,now);
}

function sendTables(room,fx,conn){
  if(conn.zone!=='conference_room')return;
  for(const other of room.conns.values()){
    if(other!==conn&&other.zone===conn.zone&&other.table)
      unicast(fx,conn.cid,{t:'table',pid:other.pid,table:other.table});
  }
}
