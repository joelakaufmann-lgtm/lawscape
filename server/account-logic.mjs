// Pure account logic: one document per e-mail, mutated only through the
// shared action reducer (js/actions.js). The Durable Object adapter persists
// the document and the idempotency ledger; this module never touches storage.
//
// Every result is `{ status, body, changed }`: an HTTP status, the JSON body
// the Worker returns verbatim, and whether the document must be persisted.

import { nightAt } from '../js/day.js';
import { freshState, normalizeSave } from '../js/state.js';
import { applyAction, isAction } from '../js/actions.js';
import { hasBoard } from '../js/data/collectibles.js';
import { normalizeAppearance } from '../js/data/appearance.js';
import { HOME_FURNITURE } from '../js/data/upgrades.js';
import { painting, paintingSlots } from '../js/data/paintings.js';

export const DOC_VERSION = 1;
export const MAX_CLIENT_ID_CHARS = 64;
export const DEFAULT_PRESENCE = Object.freeze({ name: 'Attorney', look: null, streak: 0, documentsReviewed: 0 });

export function freshDoc(email, now) {
  return { v: DOC_VERSION, email, createdAt: now, character: null, session: { lastSeq: {} }, runs: [] };
}

// Normalise whatever storage hands back so every handler sees a complete doc.
export function loadDoc(raw, email, now) {
  if (!raw || typeof raw !== 'object') return freshDoc(email, now);
  const doc = { ...freshDoc(email, raw.createdAt ?? now), ...raw };
  if (!doc.session || typeof doc.session !== 'object') doc.session = { lastSeq: {} };
  if (!doc.session.lastSeq || typeof doc.session.lastSeq !== 'object') doc.session.lastSeq = {};
  if (!Array.isArray(doc.runs)) doc.runs = [];
  if (doc.character) doc.character = normalizeSave(doc.character) ?? doc.character;
  return doc;
}

export function createMemoryLedger() {
  const rows = new Map();
  return {
    get(clientId, seq) { return rows.get(`${clientId}:${seq}`) ?? null; },
    put(clientId, seq, response) { rows.set(`${clientId}:${seq}`, response); },
    size() { return rows.size; },
  };
}

const ok = (status, body, changed = false) => ({ status, body, changed });

export function validateEnvelope(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const { clientId, seq, action } = body;
  if (typeof clientId !== 'string' || !clientId.trim() || clientId.length > MAX_CLIENT_ID_CHARS) return null;
  if (!Number.isInteger(seq) || seq < 1 || seq > Number.MAX_SAFE_INTEGER) return null;
  if (!action || typeof action !== 'object' || Array.isArray(action) || !isAction(action.type)) return null;
  return { clientId, seq, action };
}

export function meOf(doc, email) {
  const character = doc.character;
  return { ok: true, email, name: character?.name ?? null, hasCharacter: !!character, runStatus: character?.runStatus ?? null };
}

// What the bench may know about the attorney: name, Ethics and study pack.
export function benchContextOf(doc) {
  const character = doc.character;
  if (!character) return null;
  return { name: character.name, ethics: character.ethics ?? null, practicePack: character.practicePack ?? null };
}

export function presenceOf(doc) {
  const character = doc.character;
  if (!character) return { ...DEFAULT_PRESENCE };
  const s=character.deposition;
  return {
    name: character.name,
    table:character.zone==='conference_room'&&s&&!s.done?{id:s.id,mode:s.mode,startedAt:s.startedAt,paused:s.paused,introduced:s.introduced}:null,
    riding:!!(hasBoard(character)&&character.riding&&!character.fishing.cast),zone:character.zone,visited:character.visited,
    look: { ...normalizeAppearance(character), equipped: [...(character.apprenticeship?.equipped ?? [])] },
    streak: character.streak ?? 0,
    documentsReviewed: character.documentsReviewed ?? 0,
    home: homeOf(character),
  };
}

// Only the displayed paintings are public. Never send the stored collection.
export function homeOf(character) {
  const owned = Array.isArray(character?.upgrades) ? character.upgrades : [];
  const pet = character?.pet ? { kind: character.pet.kind, name: character.pet.name } : null;
  if (pet && owned.includes('pet-suit') && ['suit','wig'].includes(character.petAttire)) pet.attire = character.petAttire;
  return {
    ...(owned.includes('aquarium') ? {fish:Object.keys(character.fishing?.best || {})} : {}),
    ...(owned.includes('degree') ? {diploma:character.name} : {}),
    ...(owned.includes('mansion') && character.atMansion ? {atMansion:true} : {}),
    upgrades: HOME_FURNITURE.map((item) => item.id).filter((id) => owned.includes(id)), pet,
    paintingSlots: paintingSlots(character?.paintingSlots, owned) };
}

// The line this attorney's current run earns on the firm's billable-hours
// board. Minutes, not milliseconds, so the board is not rewritten every tick.
export function boardRowOf(doc) {
  const character = doc.character;
  if (!character?.runId) return null;
  return {
    runId: String(character.runId), name: character.name,
    minutes: Math.floor((character.billableStudyMs || 0) / 60000), billableMs: character.billableStudyMs || 0,
    casesDone: character.casesDone || 0, ended: character.runStatus === 'ended',
    paperstack: character.paperstackBest?.score || 0, paperstackLines: character.paperstackBest?.lines || 0,
    depo: depoRowOf(character),
  };
}

// The deposition board's line: one point per objection caught when defending
// and per clean question asked when taking; accuracy is the share of defend
// calls that were right (caught, or rightly let through).
export function depoRowOf(character) {
  const stats = character?.depoStats || {};
  const n = (key) => (Number.isInteger(stats[key]) && stats[key] > 0 ? stats[key] : 0);
  const calls = n('calls'), caught = n('caught');
  return { points: caught + n('asked'), caught, calls, runs: n('runs'), accuracy: calls ? Math.round(((caught + n('passed')) / calls) * 100) : 0 };
}

export const HOLMES_MAIL_LIMIT = 20;

// A reply from chambers, written by the Holmes service (never by a client
// action, so an answer cannot be forged from the browser).
export function deliverHolmesMail(doc, mail, now) {
  const character = doc.character;
  if (!character || !mail || typeof mail !== 'object') return false;
  const entry = {
    id: String(mail.id || `h-${now}`).slice(0, 40),
    q: String(mail.q || '').slice(0, 600),
    a: String(mail.a || '').slice(0, 4200),
    kind: ['answer', 'refused', 'error'].includes(mail.kind) ? mail.kind : 'answer',
    truncated: !!mail.truncated, at: now, read: false,
  };
  const list = Array.isArray(character.holmesMail) ? character.holmesMail : [];
  if (list.some((item) => item.id === entry.id)) return false;
  character.holmesMail = [entry, ...list].slice(0, HOLMES_MAIL_LIMIT);
  return true;
}

// Settle due partner replies before handing the document to a reader.
export function settleOnRead(doc, now, rng = Math.random) {
  if (!doc.character) return ok(404, { ok: false, code: 'no_character' });
  const before = JSON.stringify(doc.character);
  const character = structuredClone(doc.character);
  let changed = false;
  try {
    applyAction(character, { type: 'settle' }, { now, rng });
    changed = JSON.stringify(character) !== before;
    if (changed) doc.character = character;
  } catch { /* settle never throws for a normalised character; keep the stored copy */ }
  return ok(200, { ok: true, state: doc.character, serverNow: now }, changed);
}

function saveTurn(doc,character,ended,now) {
  doc.character=character;
  if(ended) doc.runs.push({
    runId:character.runId, name:character.name, billableStudyMs:character.billableStudyMs??0,
    casesDone:character.casesDone??0, endedAt:now,
  });
}

// Room alarms and browser checkpoints settle the same night. Either can win
// the race. A late alarm cannot affect an attorney created after that night.
export function settleFirmNight(doc,world,now,rng=Math.random){
  const p=doc.character;
  if(!p||p.runStatus!=='active'||!world?.epoch||p.firmEpoch!==world.epoch)return null;
  const {dawn,cutoff}=nightAt(world,now);
  if(dawn<world.epoch||cutoff<world.joinedAt||p.checkedDawn>=dawn)return null;
  const {result,ended}=applyAction(p,{type:'day_checkpoint',runId:p.runId},
    {now,world,online:true,background:true,rng});
  if(result.late&&!ended)p.nightNotice={epoch:world.epoch,loss:result.loss,goldLoss:result.goldLoss};
  saveTurn(doc,p,ended,now);
  return result;
}

export function applyAccountAction(doc, envelope, now, rng = Math.random, uuid, ledger = createMemoryLedger(), world=null, paintingId=null) {
  const parsed = validateEnvelope(envelope);
  if (!parsed) return ok(400, { ok: false, code: 'bad_request' });
  const { clientId, seq, action } = parsed;

  const stored = ledger.get(clientId, seq);
  if (stored) return ok(stored.status, stored.body);

  const lastSeq = doc.session.lastSeq[clientId] ?? 0;
  if (seq <= lastSeq) return ok(409, { ok: false, code: 'stale', seq, lastSeq, serverNow: now });
  doc.session.lastSeq[clientId] = seq;

  const remember = (status, body) => { ledger.put(clientId, seq, { status, body }); return ok(status, body, true); };

  if (action.type === 'create_character') {
    if (doc.character && doc.character.runStatus === 'active') {
      return remember(409, { ok: false, code: 'active', seq, message: 'This account already has an active attorney.', state: doc.character, serverNow: now });
    }
  } else if (!doc.character) {
    return remember(404, { ok: false, code: 'no_character', seq, message: 'Create an attorney first.', state: null, serverNow: now });
  }

  const character = structuredClone(doc.character ?? freshState());
  const ctx = { now, rng, online:true,world,enforceTravel:true,paintingId };
  if (uuid) ctx.uuid = uuid;
  try {
    const { result, delivered, ended } = applyAction(character, action, ctx);
    // Exclusive titles stay with the account. A new attorney starts with a bare wall.
    if (action.type === 'create_character' && doc.character) {
      character.upgrades.push(...doc.character.upgrades.filter(painting));
    }
    saveTurn(doc,character,ended,now);
    return remember(200, { ok: true, seq, state: character, result, delivered, ended, serverNow: now });
  } catch (error) {
    return remember(200, { ok: false, seq, message: error?.message || 'That is not allowed right now.', state: doc.character, serverNow: now });
  }
}
