// Online presence protocol shared by the browser client and the room service.
//
// Everything here is pure data and validation so the same rules run in the
// browser bundle and inside the Cloudflare Worker. Message shapes:
//
// Client → server (JSON text, every message `{ v: 1, t, seq, ... }`):
//   join   { zone, x, y }              enter the firm at a tile
//   zone   { zone, x, y }              change rooms (releases any desk)
//   move   { path: [[x, y], ...] }     walk a validated tile path
//   sit    { desk }                    claim an Associates' Floor desk
//   chair  { x, y }                    sit on a visitor chair or waiting bench
//   stand  {}                          release the seat or desk
//   status { kind, pack?, taskId? }    what the player is doing (label composed server-side)
//   look   { appearance, equipped }    wardrobe change
//   scene  { lines: [{ npc|null, text, delayMs }] }  timed speech bubbles for a scripted scene (a deposition)
//   debate { op: join | next | vote | leave, step?, choice? }  District Court AI debate
//   moot   { op: start | watch | leave | submit | end, id?, rev?, ... }
//   resync {}                          ask for a fresh snapshot
//   ping   {}                          answered automatically by the service
//
//   justice is server-only. A complete, temporary question and reply reach all joined players.
// Server → client (every broadcast carries a room-monotonic `seq`):
//   snapshot { seq, you: { pid, name }, players: [player...], desks: { deskId: { pid, name, since } } }
//   joined   { seq, p: player }        left   { seq, pid, reason }
//   zone     { seq, pid, zone, x, y }  moved  { seq, pid, path, at }
//   desk     { seq, deskId, pid|null, name|null }
//   status   { seq, pid, label, activity }
//   moot     { moot }                 private view per socket, also in snapshot
//   moot_error { message }            unicast to the sender
//   look     { seq, pid, look }
//   error    { code, detail }          (unicast, no seq)
//   pong     {}
// player = { pid, name, zone, x, y, path, facing, activity, desk, label, look }

import { ZONES, tileBlocked } from '../world/zones.js';
import { normalizeAppearance } from '../data/appearance.js';
import { DINING_SEATS, CAFE_MENU } from '../steakhouse.js';
import { COSMETICS, WRITING_TASKS, CAPSTONE } from '../data/apprenticeship.js';
import { PRACTICE_PACKS } from '../data/practice-packs.js';
import { mandates, lastStep } from '../data/agent-debate.js';
import { MOOT_CHARS, MOOT_INPUTS } from '../data/moot-limits.js';

export const PROTOCOL_VERSION = 1;
// Every zone is shared. Two of them come in numbered copies ("instances"):
// the apartment hallway has one per floor, and every attorney has their own
// apartment unit. Everything else is instance 0.
export const SHARED_ZONES = Object.keys(ZONES);
export const FLOORS = 5;
export const UNITS_PER_FLOOR = 2;
export const UNITS = FLOORS * UNITS_PER_FLOOR;
export const floorOfUnit = (unit) => Math.ceil(unit / UNITS_PER_FLOOR);
// Private suites share the first-floor lift. Exiting straight into the lobby
// would skip the hallway required by the first-visit travel rules.
export const hallwayForHome = inst => inst > UNITS ? 1 : floorOfUnit(inst || 1);
export const unitLabel = (unit) => `${floorOfUnit(unit)}${'ABCD'[(unit - 1) % UNITS_PER_FLOOR]}`;
export const unitsOnFloor = (floor) => Array.from({ length: UNITS_PER_FLOOR }, (_, i) => (floor - 1) * UNITS_PER_FLOOR + i + 1);
export function instanceOk(zone, inst) {
  if (zone === 'hallway') return Number.isInteger(inst) && inst >= 1 && inst <= FLOORS;
  if (zone === 'apartment') return Number.isInteger(inst) && ((inst >= 1 && inst <= UNITS) || (inst>=101 && inst<=110));
  return inst === 0;
}
export const STATUS_KINDS = ['idle', 'study', 'review', 'journal', 'library', 'desk', 'lounge', 'depo_defend', 'depo_take'];
// Every scripted character in the world, by id: a scene may put words in their mouths.
export const NPC_IDS = [...new Set(Object.values(ZONES).flatMap((zone) => (zone.npcs || []).map((npc) => npc.id)))];
export const CLOSE_CODES = { idle: 4001, replaced: 4002, full: 4003, abuse: 4008 };
export const LIMITS = {
  messageBytes: 2048,
  mootChars: MOOT_CHARS,
  mootInputs: MOOT_INPUTS,
  mootBytes: MOOT_CHARS * 6 + 512, // Worst-case JSON escaping, only for moot packets.
  pathSteps: 64,
  messagesPerSecond: 20,
  burst: 40,
  tilesPerSecond: 5,
  labelChars: 40,
  deskLabelChars: 24,
  nameChars: 40,
  roomCapacity: 10,
  chatChars: 200,
  chatPerWindow: 5,
  chatWindowMs: 10_000,
  sceneLines: 6,
  sceneChars: 900,
  scenePerWindow: 12,
  sceneWindowMs: 10_000,
  sceneDelayMs: 30_000,
  idleMs: 120_000,
};
export const ERROR_CODES = ['bad_message', 'bad_zone', 'bad_move', 'desk_taken', 'bad_desk', 'full', 'rate', 'not_joined', 'chat_rate', 'scene_rate', 'locked', 'not_home'];

const isInt = (value) => Number.isInteger(value);

export function sanitizeName(value) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, LIMITS.nameChars) || 'Attorney';
}

export function clampLabel(value) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  return text.length > LIMITS.labelChars ? `${text.slice(0, LIMITS.labelChars - 1)}…` : text;
}

// One line of chat: no control characters or markup, bounded length.
export function sanitizeChat(raw) {
  return String(raw ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, LIMITS.chatChars);
}

// The name an attorney gives their desk when claiming it: one short line.
export function sanitizeDeskLabel(raw) {
  return String(raw ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, LIMITS.deskLabelChars);
}

// Desk seats on the Associates' Floor, keyed by desk id.
export function assignedDesk(unit){return unit>0&&unit<=UNITS?(unit%2?'A':'B')+floorOfUnit(unit):null;}
export function deskSeats() {
  const table=ZONES.associates.props.find(p=>p.type==='readingtable');
  return {...Object.fromEntries(Array.from({length:10},(_,i)=>['S'+(i+1),{x:table.x,y:table.y-1,deskX:table.x,deskY:table.y}])),...Object.fromEntries(ZONES.associates.props
    .filter((prop) => prop.type === 'opendesk')
    .map((prop) => [prop.deskId, { x: prop.seat.x, y: prop.seat.y, deskX: prop.x, deskY: prop.y }]))};
}

function tileInZone(zone, x, y) {
  const def = ZONES[zone];
  return !!def && isInt(x) && isInt(y) && x >= 0 && y >= 0 && x < def.w && y < def.h && !tileBlocked(def.tile(x, y))
    && !(def.walls && (x === 0 || y === 0));
}

// Only counsel's submissions travel over the wire. The pinned rehearsal
// engine supplies every question and speaker independently on each client.
function validateMoot(raw, seq) {
  const { op, id, rev, docket, advocate, format, turn, reserve = 3, pass = false, yieldTime = false } = raw;
  const bad = { ok: false, code: 'bad_message' };
  const accept = data => ({ ok: true, msg: { t: 'moot', op, seq, ...data } });
  if (op === 'start') {
    if (typeof docket !== 'string' || !/^\d{2}-\d{1,5}$/.test(docket) ||
        !['short','round','full','branch'].includes(format) ||
        !(isInt(advocate) && advocate >= 0 && advocate <= 2 || advocate === 'all' && format === 'full') ||
        !isInt(reserve) || reserve < 0 || reserve > 5 ||
        (format === 'branch' ? !isInt(turn) || turn <= 0 : turn != null && turn !== 0)) return bad;
    return accept({ docket, advocate, format, reserve, ...(turn ? { turn } : {}) });
  }
  if (typeof id !== 'string' || !id || id.length > 64) return bad;
  if (['watch','leave','end'].includes(op)) return accept({ id });
  if (op !== 'submit' || !isInt(rev) || rev < 0 || rev > MOOT_INPUTS ||
      typeof pass !== 'boolean' || typeof yieldTime !== 'boolean' ||
      (raw.answer !== undefined && typeof raw.answer !== 'string')) return bad;
  const answer = (raw.answer ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim();
  if (answer.length > MOOT_CHARS || pass === !!answer) return bad;
  return accept({ id, rev, answer, pass, yieldTime });
}

export function validateClientMessage(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, code: 'bad_message' };
  if (raw.v !== PROTOCOL_VERSION || typeof raw.t !== 'string') return { ok: false, code: 'bad_message' };
  const seq = isInt(raw.seq) ? raw.seq : 0;
  switch (raw.t) {
    case 'recess':
      return typeof raw.active==='boolean' ? {ok:true,msg:{t:'recess',active:raw.active,seq}} : {ok:false,code:'bad_message'};
    case 'moot': return validateMoot(raw, seq);
    case 'debate': {
      const { op, step, choice } = raw;
      if (op === 'join' || op === 'leave') return { ok: true, msg: { t: 'debate', op, seq } };
      if (!isInt(step) || step < 0 || step > lastStep ||
          !(op === 'next' || (op === 'vote' && isInt(choice) && choice >= 0 && choice < mandates.length))) {
        return { ok: false, code: 'bad_message' };
      }
      return { ok: true, msg: { t: 'debate', op, seq, step, choice } };
    }
    case 'practice': {
      if(!['host','join','watch','resume','roam','move','substitute','panel','jury','leave','end'].includes(raw.op))return {ok:false,code:'bad_message'};
      const token=key=>typeof raw[key]==='string'&&raw[key].length<=100?raw[key]:'';
      return {ok:true,msg:{t:'practice',seq,op:raw.op,version:raw.version,rev:raw.rev,judge:token('judge'),move:token('move'),session:token('session'),...(raw.op==='jury'?{focus:token('focus')}:{})}};
    }
    case 'join':
    case 'zone': {
      if (!SHARED_ZONES.includes(raw.zone)) return { ok: false, code: 'bad_zone' };
      const inst = raw.inst === undefined ? 0 : raw.inst;
      if (!instanceOk(raw.zone, inst)) return { ok: false, code: 'bad_zone' };
      if (!tileInZone(raw.zone, raw.x, raw.y)) return { ok: false, code: 'bad_move' };
      const hearing = raw.t==='zone' && raw.zone==='courtroom' && raw.hearing===true;
      return { ok: true, msg: { t: raw.t, seq, zone: raw.zone, inst, x: raw.x, y: raw.y, ...(raw.zone==='apartment'&&raw.poolRoom===true?{poolRoom:true}:{}), ...(hearing?{hearing:true}:{}) } };
    }
    case 'move': {
      const path = raw.path;
      if (!Array.isArray(path) || !path.length || path.length > LIMITS.pathSteps) return { ok: false, code: 'bad_move' };
      const steps = [];
      for (const step of path) {
        if (!Array.isArray(step) || step.length !== 2 || !isInt(step[0]) || !isInt(step[1])) return { ok: false, code: 'bad_move' };
        const prev = steps.at(-1);
        if (prev && Math.abs(prev[0] - step[0]) + Math.abs(prev[1] - step[1]) !== 1) return { ok: false, code: 'bad_move' };
        steps.push([step[0], step[1]]);
      }
      return { ok: true, msg: { t: 'move', seq, path: steps } };
    }
    case 'chair':
      return isInt(raw.x)&&isInt(raw.y)
        ? {ok:true,msg:{t:'chair',seq,x:raw.x,y:raw.y}} : {ok:false,code:'bad_message'};
    case 'student': {
      const bench=ZONES.law_school.props.find(p=>p.type==='tier'&&p.x===raw.x&&p.y===raw.y);
      return bench?{ok:true,msg:{t:'student',seq,x:bench.x,y:bench.y}}:{ok:false,code:'bad_message'};
    }
    case 'sit': {
      if (typeof raw.desk !== 'string' || !deskSeats()[raw.desk]) return { ok: false, code: 'bad_desk' };
      return { ok: true, msg: { t: 'sit', seq, desk: raw.desk, label: sanitizeDeskLabel(raw.label) } };
    }
    case 'dining': {
      if (!DINING_SEATS.some((table) => table.id === raw.table) || !['sit','order','eat','leave'].includes(raw.action)) return { ok: false, code: 'bad_message' };
      if (raw.meal !== undefined && !CAFE_MENU.some(item => item.id === raw.meal)) return { ok: false, code: 'bad_message' };
      return { ok: true, msg: { t: 'dining', seq, table: raw.table, action: raw.action, meal: raw.meal } };
    }
    case 'chat': {
      const text = sanitizeChat(raw.text);
      if (!text) return { ok: false, code: 'bad_message' };
      return { ok: true, msg: { t: 'chat', seq, text } };
    }
    case 'scene': {
      if (!Array.isArray(raw.lines) || !raw.lines.length || raw.lines.length > LIMITS.sceneLines) return { ok: false, code: 'bad_message' };
      const lines = [];
      let chars = 0;
      for (const line of raw.lines) {
        if (!line || typeof line !== 'object') return { ok: false, code: 'bad_message' };
        const text = sanitizeChat(line.text);
        if (!text) return { ok: false, code: 'bad_message' };
        const npc = line.npc == null ? null : line.npc;
        if (npc !== null && !NPC_IDS.includes(npc)) return { ok: false, code: 'bad_message' };
        chars += text.length;
        if (chars > LIMITS.sceneChars) return { ok: false, code: 'bad_message' };
        lines.push({ npc, text, delayMs: isInt(line.delayMs) ? Math.max(0, Math.min(LIMITS.sceneDelayMs, line.delayMs)) : 0 });
      }
      return { ok: true, msg: { t: 'scene', seq, lines } };
    }
    case 'ring': {
      if (!instanceOk('apartment', raw.unit) || raw.unit>UNITS) return { ok: false, code: 'bad_zone' };
      return { ok: true, msg: { t: 'ring', seq, unit: raw.unit } };
    }
    case 'admit': {
      if (typeof raw.pid !== 'string' || !/^[A-Za-z0-9]{1,16}$/.test(raw.pid)) return { ok: false, code: 'bad_message' };
      return { ok: true, msg: { t: 'admit', seq, pid: raw.pid, ok: raw.ok !== false } };
    }
    case 'stand':
    case 'resync':
    case 'ping':
      return { ok: true, msg: { t: raw.t, seq } };
    case 'status': {
      if (!STATUS_KINDS.includes(raw.kind)) return { ok: false, code: 'bad_message' };
      const msg = { t: 'status', seq, kind: raw.kind };
      if (typeof raw.pack === 'string' && PRACTICE_PACKS.some((pack) => pack.id === raw.pack)) msg.pack = raw.pack;
      if (typeof raw.taskId === 'string' && [...WRITING_TASKS, CAPSTONE].some((task) => task.id === raw.taskId)) msg.taskId = raw.taskId;
      return { ok: true, msg };
    }
    case 'look': {
      const equipped = Array.isArray(raw.equipped) ? raw.equipped.filter((id) => COSMETICS.some((item) => item.id === id)).slice(0, COSMETICS.length) : [];
      return { ok: true, msg: { t: 'look', seq, appearance: normalizeAppearance(raw.appearance || {}), equipped } };
    }
    default:
      return { ok: false, code: 'bad_message' };
  }
}

// Human-readable status tag composed from a whitelisted kind plus numbers the
// service trusts (the account's streak and review count), never free text.
export function composeStatusLabel(kind, detail = {}, progress = {}) {
  const streak = isInt(progress.streak) ? progress.streak : 0;
  const reviewed = isInt(progress.documentsReviewed) ? progress.documentsReviewed : 0;
  switch (kind) {
    case 'review': return clampLabel(`Document review · cycle ${reviewed + 1}`);
    case 'study': {
      const pack = PRACTICE_PACKS.find((item) => item.id === detail.pack);
      const name = pack ? pack.label : 'ethics';
      return clampLabel(`Studying ${name} · streak x${streak}`);
    }
    case 'journal': {
      const task = [...WRITING_TASKS, CAPSTONE].find((item) => item.id === detail.taskId);
      return clampLabel(task ? `Writing: ${task.title}` : 'In the journal');
    }
    case 'library': return 'At the Rule Library';
    case 'desk': return 'At my desk';
    case 'lounge': return 'At Shannon’s bar';
    case 'depo_defend': return 'Defending a deposition';
    case 'depo_take': return 'Taking a deposition';
    default: {
      const zone = ZONES[detail.zone];
      return clampLabel(zone ? `Exploring ${zone.name.replace(/^Hardsell & Firestone — /, '')}` : 'Exploring the firm');
    }
  }
}

// Client-side: what to tell the room, from what the interface is showing.
// Pure so it can be unit-tested; main.js builds the context object.
export function deriveStatus(ctx = {}) {
  if (ctx.reviewing) return { kind: 'review' };
  if (ctx.deposition === 'defend' || ctx.deposition === 'take') return { kind: `depo_${ctx.deposition}` };
  if (ctx.mailOpen && ctx.scenarioOpen) return { kind: 'study', pack: ctx.pack };
  if (ctx.journalOpen) return ctx.taskId ? { kind: 'journal', taskId: ctx.taskId } : { kind: 'journal' };
  if (ctx.rulesOpen) return { kind: 'library' };
  if (ctx.seated) return { kind: 'desk' };
  if (ctx.activity === 'sitting' && ctx.zone === 'sidebar') return { kind: 'lounge' };
  return { kind: 'idle' };
}

export function sameStatus(a, b) {
  return !!a && !!b && a.kind === b.kind && (a.pack ?? null) === (b.pack ?? null) && (a.taskId ?? null) === (b.taskId ?? null);
}

// Activity pose other players should render for a status kind.
export function activityForStatus(kind, seated) {
  if (kind === 'review') return 'reviewing';
  if (seated || kind === 'desk' || kind === 'lounge') return 'sitting';
  return null;
}
