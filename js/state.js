// Player state + persistence. Single mutable `state` object, saved to localStorage.
//
// Economy: GOLD is earned by answering BarMail ethics scenarios correctly and
// spent on office/apartment upgrades. ETHICS is the health bar — wrong answers
// damage it, two correct answers in a row heal it, and at 0 you are disbarred
// and the save is wiped.

import { CAMPUS } from './data/campus.js';
import { EAST_ZONES } from './world/east.js';
import { isCareer } from './data/careers.js';
import { normalizeListening } from './data/soundtrack.js';
import { paintingSlots } from './data/paintings.js';
import { practicePack } from './data/practice-packs.js';
import { ALL_MAIL_SCENARIOS } from './data/mail.js';
import { tidyWishlist, hasBoard } from './data/collectibles.js';
import { freshApprenticeship, grantUnlocks } from './apprenticeship.js';
import { newDay, restoreDay, MINUTE_MS } from './day.js';
import { normalizeAppearance, CLOTHING } from './data/appearance.js';
import { freshCanadaProgress, normalizeCanadaProgress } from './canada.js';
import { DEFAULT_BUTLER_NAME, cleanButlerName, petKind, sanitizePetName } from './data/pets.js';
import { ARCADE_GAMES } from './data/work.js';
import { DEPOSITIONS, OBJECTION_KEYS } from './data/deposition.js';
import { DEPOSITION_OBJECTION_MS,DEPOSITION_LEDGER_LIMIT, DEPO_STAT_KEYS, freshDepoStats, DEPOSITION_MS_MAX } from './data/work.js';
import { DEPOSITION_MODES, DEPOSITION_JURISDICTIONS, startDeposition } from './deposition.js';

const SAVE_KEY = 'lawscape_save_v2'; // Preserve the legacy origin/key on migration.
// 7: arcade credits, drunk-at-work ledger, espresso cooldown, pet, per-pack
//    correct counts, Canada promoted from 'canada-test' to 'canada'.
export const SCHEMA_VERSION = 11;
// 'local' writes the character to localStorage; 'server' means an online
// account owns the character and save() must never write it to this browser.
let persistence = 'local';
export function setPersistence(mode) { persistence = mode === 'server' ? 'server' : 'local'; }
export function persistenceMode() { return persistence; }

function newRunId() {
  // Workers forbid random values during module evaluation, where the singleton
  // below is first built; handlers always replace that placeholder run.
  try { return globalThis.crypto?.randomUUID?.() || `run-${Date.now()}-${Math.random().toString(36).slice(2)}`; }
  catch { return 'run-pending'; }
}

export const BASE_MAX_ETHICS = 100;
export const MISSED_LIMIT = 300; // study-list entries kept per character
export const MONEYBAGS_MAX_ETHICS = 50;
const scoredIds = new Set(ALL_MAIL_SCENARIOS.map(s => s.id));

export function freshState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    runId: newRunId(),
    runStatus: 'active',
    visited: [], met:{}, guestVisit:false, shipment:0, firmEpoch:0,restedDawn:0,board:false, riding:false, teleport:false,
    clock: newDay(), cafeAt: null, cafeDelivery: null, incidents: [], redacreDay: null,
    wishlist: [], petAttire: 'off', atMansion: false, poolRoom: false,
    outfits: [], legacySuit: null,
    fishing: { rod:false, best:{}, cast:null, serial:0 },
    career: 'firm',
    mineral: { role:null, interviews:{}, statements:{} },
    apprenticeship: freshApprenticeship(),
    canada: freshCanadaProgress(),
    silhouette: 'tailored',
    glasses: false,
    facialHair: 0,
    faceShape: 0,
    outfit: 'trousers',
    tieColor: '#6e2436',
    shirtColor: '#f3eee1',
    sidebarDrinks: 0,
    slowUntil: 0,
    name: 'Alex Barrister',
    gender: 'nonbinary',   // 'male' | 'female' | 'nonbinary'
    suitColor: '#1f3a5f',
    skin: 0,
    hair: 0,               // hair color index (PAL.hair)
    hairStyle: 0,          // stable style index; see data/appearance.js
    eye: 0,                // eye color index (PAL.eyes)
    gold: 0,
    claimedGoldWrits: [],
    ethics: BASE_MAX_ETHICS,
    streak: 0,             // consecutive correct answers
    wrongStreak: 0,        // consecutive wrong answers
    casesDone: 0,          // total scenarios answered
    correctDone: 0,        // total answered correctly
    documentsReviewed: 0,  // completed one-minute document-review cycles
    billableStudyMs: 0,    // visible time spent reading/answering BarMail
    tipsPurchased: 0,      // ethics tips purchased from Linda Firestone
    hintsPurchased: 0,     // 100-gold relevant-rule research from Riley
    hrEmailsSent: 0,       // emails to HR (bug reports / working-conditions complaints)
    moneybagsStolen: false,    // client gold taken from Jim Hardsell's safe
    moneybagsPurchases: 0,     // upgrade purchases made after taking the gold
    seen: [],              // scenario ids already served this cycle
    practicePack: 'mixed', // Keep an existing attorney’s explicit selection on resume.
    mpreIntro: true,       // Only a fresh attorney gets Linda’s opening mail.
    packCorrect: {},       // correct answers per practice pack id, e.g. { sqe: 5 } (wardrobe unlocks)
    arcadeCredits: 0,      // arcade rounds already paid for (both cabinets)
    arcadeRound: null,     // null | { game, seed, at }: a credit spent on a round not yet reported
    arcadePayDay: '',      // UTC day the Paper Stack payout ledger covers
    arcadePaidToday: 0,    // Paper Stack gold paid on that day
    paperstackBest: null,  // null | { score, lines, level, at }
    deposition:null,depoSerial:0,
    depositionPaid: {},    // { 'demo:defend': 'YYYY-MM-DD' }: sides already attempted today
    depositionLedger: [],  // learning ledger: one line per call at the table, newest last
    depoStats: freshDepoStats(), // running totals of every call (the firm board reads these)
    drunkPenaltyFor: 0,    // slowUntil value of the drinking episode already charged at work
    lastEspressoAt: 0,     // epoch ms of the last office espresso (cooldown)
    lastSnackAt: 0,        // epoch ms of the last office fridge snack (cooldown)
    lastZenAt: 0,          // epoch ms of the last settled zen garden (cooldown)
    holmesMail: [],        // Older saves may contain private chambers mail. Never show or publish it.
    noteIds: [],           // scored questions in order of last answer, newest last
    noteProgress: {},      // private counts and first/latest answer times, no copied content
    missed: [],            // wrong answers to review: [{ id, choiceIndex, at }], newest last
    butlerName: '',
    pet: null,             // null | { kind: 'cat' | 'dog', name, adoptedAt }
    upgrades: [],
    listening: normalizeListening(),
    paintingSlots: paintingSlots(),
    zone: 'office',
    pos: { x: 6, y: 10 },
    lastRestAt: 0,
    whiskeyDrinks: 0,      // first drink teaches impairment; a second prompts help
    docReviewStartedAt: 0, // epoch ms when the current document-review session began (0 = not reviewing)
    lastDocReviewAt: 0,    // epoch ms of the last paid review cycle (keeps the cadence across saves)
    lastStudyTickAt: 0,    // epoch ms of the last credited billable-study tick (server clamps credit)
    hintScenarioId: null,  // scenario whose rule Riley has already researched this attempt
    endedAt: 0,            // epoch ms when the run ended (0 while active)
  };
}

// Keep one stable object reference so both the ES-module source and the
// generated, file://-friendly browser bundle observe loaded/reset state.
export const state = freshState();

// Replace the singleton's contents in place. `preserve` keeps client-only
// fields (such as the live tile position) when a server document arrives.
export function replaceState(next, { preserve = [] } = {}) {
  const kept = Object.fromEntries(preserve.filter((key) => key in state).map((key) => [key, state[key]]));
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state, next, kept);
}

// Player-parameterised rule helpers. Rule modules must use these (never the
// singleton) so the same code can run inside a server account object.
export function playerHasUpgrade(player, id) {
  return player.upgrades.includes(id);
}

export function playerMaxEthics(player) {
  if (player.moneybagsStolen) return MONEYBAGS_MAX_ETHICS;
  return BASE_MAX_ETHICS
    + (playerHasUpgrade(player, 'mattress') ? 20 : 0)
    + (playerHasUpgrade(player, 'kitchen') ? 10 : 0)
    + (playerHasUpgrade(player, 'liz_chair') ? 10 : 0);
}

export function healPlayer(player, n) {
  player.ethics = Math.min(playerMaxEthics(player), player.ethics + n);
}

// Returns true if the player just got disbarred.
export function damagePlayer(player, n) {
  player.ethics = Math.max(0, player.ethics - n);
  if (player.ethics <= 0) player.runStatus = 'ended';
  return player.ethics <= 0;
}

export function hasUpgrade(id) { return playerHasUpgrade(state, id); }

// While visiting another attorney's apartment the furniture on screen is
// theirs: `home` contains the visible furnishings and speaker selection, or null
// when the apartment shown is the player's own.
let homeView = null;
export function setHomeView(home) {
  const upgrades = Array.isArray(home?.upgrades) ? home.upgrades : [];
  homeView = home && typeof home === 'object' ? {
    upgrades,
    listening: normalizeListening({ apartment_speakers: home.speakerTrack }, upgrades),
    butlerName: cleanButlerName(home.butlerName),
    pet: home.pet || null, atMansion: home.atMansion === true,
    fish: home.fish || [], diploma: home.diploma || '', paintingSlots: paintingSlots(home.paintingSlots),
  } : null;
}
export function homePaintings() { return (homeView || state).paintingSlots; }
export function homeSpeakerTrack() {
  return homeHas('apartment_speakers') ? (homeView || state).listening.apartment_speakers : null;
}
export function visitingHome() { return !!homeView; }
export function homeHas(id) { return homeView ? homeView.upgrades.includes(id) : hasUpgrade(id); }
export function homeButlerName() { return (homeView || state).butlerName || DEFAULT_BUTLER_NAME; }
export function homePet() {
  if (homeView) return homeView.pet;
  return state.pet && state.petAttire !== 'off' ? {...state.pet, attire:state.petAttire} : state.pet;
}
export function homeFish() { return homeView ? homeView.fish : Object.keys(state.fishing.best); }
export function homeDiploma() { return homeView ? homeView.diploma : state.name; }
export function inMansion() { return (homeView || state).atMansion; }
export function maxEthics() { return playerMaxEthics(state); }
export function healEthics(n) { healPlayer(state, n); }
export function damageEthics(n) { return damagePlayer(state, n); }

export function save() {
  if (persistence === 'server') return true; // the account service owns this character
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch { return false; /* storage unavailable — play session-only */ }
}

export function hasSave() {
  try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; }
}

// Only store references to scored BarMail. Ungraded practice lives in the UI.
function restoreNotes(next, data) {
  const saved = Array.isArray(data.noteIds) ? data.noteIds : [];
  const open = new Map(next.missed.map(entry => [entry.id, entry]));
  // Prior saves kept only mistakes in noteIds. Recover other known answers
  // from this round without disturbing the order of the saved notebook.
  const ids = new Set();
  for (const id of [...next.seen, ...open.keys(), ...saved]) {
    if (!scoredIds.has(id)) continue;
    ids.delete(id);
    ids.add(id);
  }
  next.noteIds = [...ids].slice(-MISSED_LIMIT);
  next.noteProgress = {};
  for (const id of next.noteIds) {
    const record = data.noteProgress?.[id];
    const miss = open.get(id);
    const valid = Number.isSafeInteger(record?.attempts) && record.attempts > 0
      && Number.isSafeInteger(record.misses) && record.misses >= (miss ? 1 : 0) && record.misses <= record.attempts;
    // For legacy data, count only the replies we can infer. A saved mistake
    // outside the review queue was subsequently answered correctly.
    const corrected = !data.noteProgress && saved.includes(id) && !miss;
    const at = valid ? record.at : miss?.at;
    // A legacy miss only dates the last wrong reply. Leave its first date unknown.
    const first = valid ? record.firstAt : 0;
    next.noteProgress[id] = {
      at: Number.isSafeInteger(at) && at > 0 && at <= 8.64e15 ? at : 0,
      firstAt: Number.isSafeInteger(first) && first > 0 && first <= 8.64e15 ? first : 0,
      attempts: valid ? record.attempts : corrected ? 2 : 1,
      misses: valid ? record.misses : miss || corrected ? 1 : 0,
    };
  }
}

// Normalise a saved or server-held character document into a complete state
// object. Returns null when the document is unusable or from a newer schema.
export function normalizeSave(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  if (data.schemaVersion > SCHEMA_VERSION) return null;
  const next = Object.assign(freshState(), data);
  next.schemaVersion = SCHEMA_VERSION;
  next.redacreDay=Number.isSafeInteger(data.redacreDay)&&data.redacreDay>=1 ? data.redacreDay : null;
  next.board=data.board===true;
  next.teleport=data.teleport===true;
  next.claimedGoldWrits=Array.isArray(data.claimedGoldWrits)
    ? [5000, 50000].filter(amount => data.claimedGoldWrits.includes(amount)) : [];
  const visits=Array.isArray(data.visited)?data.visited.slice(0,100):[
    data.zone||'office',data.fishing?.rod&&'depot',Object.keys(data.fishing?.best||{}).length&&'street',
    data.outfits?.length&&'tailor',data.deposition&&'conference_room',
    Array.isArray(data.missed)&&data.missed.some(m=>m?.reviewed)&&'law_library',
    data.mineral?.role==='defense'&&'defender',data.mineral?.role==='prosecution'&&'prosecutor'
  ];
  // Return saves from the retired MBC side room to the newsroom entrance.
  if(data.zone==='podcast_studio'){
    next.zone='newsroom';
    next.pos={...EAST_ZONES.newsroom.spawn};
    visits.push(next.zone);
  }
  next.guestVisit=data.guestVisit===true && data.zone==='apartment';
  next.shipment=[1,2,3].includes(data.shipment)?data.shipment:0;
  next.met={};
  for(const [id,event] of Object.entries(data.met||{}).slice(0,192)){
    if(/^[a-z][a-z0-9_-]{0,39}$/.test(id)&&Number.isFinite(event?.first)&&Object.hasOwn(CAMPUS,event.place)){
      next.met[id]={first:event.first,place:event.place};
    }
  }
  next.visited=[...new Set(visits.filter(id=>Object.hasOwn(CAMPUS,id)))];
  // Preserve the local time and the remaining cafe cooldown from accelerated saves.
  const previousMinute=data.schemaVersion<10?750:data.schemaVersion===10?1_109_250/1440:MINUTE_MS;
  next.cafeAt = Number.isFinite(data.cafeAt) && data.cafeAt>=0 ? data.cafeAt*(MINUTE_MS/previousMinute) : null;
  delete next.checkedDawn;
  delete next.nightNotice;
  next.cafeDelivery = Number.isFinite(data.cafeDelivery) ? data.cafeDelivery : null;
  next.clock = restoreDay(data.clock,previousMinute);
  next.incidents = Array.isArray(data.incidents) ? data.incidents.filter(e=>e && Number.isInteger(e.day) && Number.isFinite(e.loss)).slice(-100) : [];
  const suit = raw => Object.fromEntries(CLOTHING.map(key=>[key,normalizeAppearance(raw)[key]]));
  next.outfits = Array.isArray(data.outfits) ? data.outfits.filter(o=>o && CLOTHING.every(k=>o[k]===normalizeAppearance(o)[k])).map(suit) : [];
  next.legacySuit = data.legacySuit ? suit(data.legacySuit) : !next.outfits.length ? suit(data) : null;
  const fishing = data.fishing || {};
  next.fishing = {rod:fishing.rod===true, serial:Number.isSafeInteger(fishing.serial) ? fishing.serial:0,
    cast:fishing.cast && Number.isInteger(fishing.cast.id) ? fishing.cast:null,
    best:Object.fromEntries(Object.entries(fishing.best||{}).filter(([key,v])=>['mud','glass','jaw'].includes(key)&&Number.isFinite(v)))};
  const mineral = data.mineral || {};
  next.mineral = {role:['defense','prosecution'].includes(mineral.role)?mineral.role:null,
    interviews:{...mineral.interviews}, statements:{...mineral.statements}};
  next.career = isCareer(data.career) ? data.career : next.mineral.role || 'firm';
  next.canada = normalizeCanadaProgress(data.canada);
  Object.assign(next, normalizeAppearance(next));
  delete next.sidebar; // the lounge's private notes are gone
  next.apprenticeship = Object.assign(freshApprenticeship(), data.apprenticeship || {});
  for (const key of ['attempts', 'requests', 'cosmetics', 'equipped']) {
    next.apprenticeship[key] = Array.isArray(next.apprenticeship[key]) ? [...next.apprenticeship[key]] : [];
  }
  for (const key of ['drafts', 'reviews', 'reviewDrafts']) {
    if (!next.apprenticeship[key] || typeof next.apprenticeship[key] !== 'object' || Array.isArray(next.apprenticeship[key])) next.apprenticeship[key] = {};
  }
  if (!Array.isArray(next.upgrades)) next.upgrades = [];
  const renamed = { office_window: 'work_phone', artwork: 'snack_fridge' }; // pre-0.7.0 and pre-0.9.0 ids
  next.upgrades = [...new Set(next.upgrades.map((id) => renamed[id] || id))];
  next.listening = normalizeListening(data.listening, next.upgrades);
  next.paintingSlots = paintingSlots(data.paintingSlots, next.upgrades);
  for (const key of ['slowUntil', 'docReviewStartedAt', 'lastDocReviewAt', 'lastStudyTickAt', 'endedAt', 'lastRestAt', 'billableStudyMs', 'arcadeCredits', 'arcadePaidToday', 'drunkPenaltyFor', 'lastEspressoAt', 'lastSnackAt', 'lastZenAt']) {
    if (!Number.isFinite(next[key]) || next[key] < 0) next[key] = 0;
  }
  if (!next.packCorrect || typeof next.packCorrect !== 'object' || Array.isArray(next.packCorrect)) next.packCorrect = {};
  next.packCorrect = Object.fromEntries(Object.entries(next.packCorrect).filter(([,n]) => Number.isSafeInteger(n) && n >= 0));
  if (!Number.isSafeInteger(next.correctDone) || next.correctDone < 0) next.correctDone = 0;
  const round = next.arcadeRound;
  next.arcadeRound = round && typeof round === 'object' && ARCADE_GAMES.includes(round.game) && Number.isInteger(round.seed)
    ? { game: round.game, seed: round.seed, at: Number.isFinite(round.at) ? round.at : 0 } : null;
  if (typeof next.arcadePayDay !== 'string') next.arcadePayDay = '';
  const depo = next.deposition;
  if (depo && typeof depo === 'object' && DEPOSITIONS[depo.id] && DEPOSITION_MODES.includes(depo.mode) && Number.isInteger(depo.turn) && depo.turn >= 0) {
    const jurisdiction = DEPOSITION_JURISDICTIONS.includes(depo.jurisdiction) ? depo.jurisdiction : 'federal';
    const base = startDeposition(depo.id, depo.mode, jurisdiction);
    const pending = depo.pending && typeof depo.pending === 'object' && Number.isInteger(depo.pending.optionIndex) && OBJECTION_KEYS.includes(depo.pending.flaw)
      ? { optionIndex: depo.pending.optionIndex, flaw: depo.pending.flaw } : null;
    next.deposition = {
      id: depo.id, mode: depo.mode, jurisdiction, turn: depo.turn, used: Array.isArray(depo.used) ? depo.used.filter(Number.isInteger) : [], pending, done: !!depo.done, ...(depo.done && depo.awaitingExit===true ? {awaitingExit:true} : {}),
      tally: Object.fromEntries(Object.keys(base.tally).map((key) => [key, Number.isInteger(depo.tally?.[key]) ? depo.tally[key] : 0])),
      exhibits: Array.isArray(depo.exhibits) ? depo.exhibits.filter((id) => (DEPOSITIONS[depo.id].exhibits || []).some((exhibit) => exhibit.id === id)) : [],
      run:String(depo.run||'legacy-'+(depo.startedAt||0)).slice(0,128),revision:Number.isSafeInteger(depo.revision)?depo.revision:0,
      introduced:[...new Set((Array.isArray(depo.introduced)?depo.introduced:[]).filter(id=>DEPOSITIONS[depo.id].exhibits?.some(e=>e.id===id)))],
      paused:depo.paused===true,remaining:Number.isFinite(depo.remaining)?Math.max(0,Math.min(DEPOSITION_OBJECTION_MS,depo.remaining)):DEPOSITION_OBJECTION_MS,
      deadline:Number.isFinite(depo.deadline)&&!depo.paused?depo.deadline:0,
      totals:{gold:Number(depo.totals?.gold)||0,ethics:Number(depo.totals?.ethics)||0},
      transcript:Array.isArray(depo.transcript)?depo.transcript.filter(e=>typeof e?.text==='string'&&typeof e.who==='string').slice(-180):[], paid: !!depo.paid, startedAt: Number.isFinite(depo.startedAt) ? depo.startedAt : 0,
    };
  } else next.deposition = null;
  const LEDGER_RESULTS = ['correct', 'wrong', 'missed', 'clean', 'drawn', 'withdrawn', 'pressed', 'refused'];
  next.depositionLedger = Array.isArray(next.depositionLedger)
    ? next.depositionLedger.filter((e) => e && typeof e === 'object' && DEPOSITIONS[e.file] && DEPOSITION_MODES.includes(e.mode) && Number.isInteger(e.turn) && e.turn >= 0 && LEDGER_RESULTS.includes(e.result) && typeof e.call === 'string')
      .map((e) => ({ ...(typeof e.run==='string'?{run:e.run.slice(0,128)}:{}),at: Number.isFinite(e.at) ? e.at : 0, file: e.file, mode: e.mode, jurisdiction: DEPOSITION_JURISDICTIONS.includes(e.jurisdiction) ? e.jurisdiction : 'federal', turn: e.turn, option: Number.isInteger(e.option) ? e.option : null, call: e.call.slice(0, 20), result: e.result, right: OBJECTION_KEYS.includes(e.right) ? e.right : null, ms: Number.isFinite(e.ms) && e.ms > 0 ? Math.min(DEPOSITION_MS_MAX, Math.round(e.ms)) : 0 }))
      .slice(-DEPOSITION_LEDGER_LIMIT)
    : [];
  next.depoStats = Object.fromEntries(DEPO_STAT_KEYS.map((key) => [key, Number.isInteger(next.depoStats?.[key]) && next.depoStats[key] >= 0 ? next.depoStats[key] : 0]));
  next.depositionPaid = next.depositionPaid && typeof next.depositionPaid === 'object' && !Array.isArray(next.depositionPaid)
    ? Object.fromEntries(Object.entries(next.depositionPaid).filter(([key, day]) => /^[a-z0-9_-]+:(defend|take)$/.test(key) && /^\d{4}-\d{2}-\d{2}$/.test(String(day))))
    : {};
  const best = next.paperstackBest;
  next.paperstackBest = best && typeof best === 'object' && Number.isInteger(best.score) && best.score > 0
    ? { score: best.score, lines: Number.isInteger(best.lines) ? best.lines : 0, level: Number.isInteger(best.level) ? best.level : 0, at: Number.isFinite(best.at) ? best.at : 0 } : null;
  next.pet = next.pet && typeof next.pet === 'object' && petKind(next.pet.kind)
    ? { kind: next.pet.kind, name: sanitizePetName(next.pet.name), adoptedAt: Number.isFinite(next.pet.adoptedAt) ? next.pet.adoptedAt : 0 }
    : null;
  next.atMansion = data.atMansion === true && next.zone === 'apartment' && next.upgrades.includes('mansion');
  next.poolRoom = data.poolRoom === true && (next.atMansion || next.guestVisit);
  next.butlerName = next.upgrades.includes('butler') ? cleanButlerName(data.butlerName) : '';
  next.petAttire = next.pet && next.upgrades.includes('pet-suit') && ['suit','wig'].includes(data.petAttire) ? data.petAttire : 'off';
  // Credit practice done before the Depot opened. Never spend gold on migration.
  grantUnlocks(next);
  const owned=new Set(next.apprenticeship.cosmetics);
  next.apprenticeship.equipped=next.apprenticeship.equipped.filter(id=>owned.has(id));
  next.riding = hasBoard(next) && data.riding === true;
  tidyWishlist(next);
  next.practicePack = practicePack(next.practicePack === 'canada-test' ? 'canada' : next.practicePack).id;
  next.mpreIntro = data.mpreIntro === true && next.practicePack === 'mixed';
  if (typeof next.hintScenarioId !== 'string') next.hintScenarioId = null;
  if (!Array.isArray(next.seen)) next.seen = [];
  next.missed = Array.isArray(next.missed)
    ? next.missed.filter((m) => m && typeof m === 'object' && typeof m.id === 'string' && Number.isInteger(m.choiceIndex)).map((m) => ({ id: m.id, choiceIndex: m.choiceIndex, ...(m.reviewed ? {reviewed:true}:{}), at: Number.isFinite(m.at) ? m.at : 0 })).slice(-MISSED_LIMIT)
    : [];
  restoreNotes(next, data);
  next.holmesMail = Array.isArray(next.holmesMail)
    ? next.holmesMail.filter((m) => m && typeof m === 'object' && typeof m.id === 'string').slice(0, 20)
      .map((m) => ({ id: m.id, q: String(m.q ?? ''), a: String(m.a ?? ''), kind: m.kind === 'refused' || m.kind === 'error' ? m.kind : 'answer', truncated: !!m.truncated, at: Number.isFinite(m.at) ? m.at : 0, read: !!m.read }))
    : [];
  if (!next.pos || !Number.isFinite(next.pos.x) || !Number.isFinite(next.pos.y)) next.pos = { x: 6, y: 10 };
  next.ethics = Math.min(next.ethics, playerMaxEthics(next));
  if (next.ethics <= 0) next.runStatus = 'ended';
  return next;
}

export function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const next = normalizeSave(JSON.parse(raw));
    if (!next) return false;
    replaceState(next);
    return true;
  } catch { return false; }
}

// Identity only: an online account may be seeded from a local character's
// name, gender and appearance. Gold, Ethics and history never leave the browser.
export function readLocalSeed() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    const fresh = freshState();
    return {
      name: typeof data.name === 'string' && data.name.trim() ? data.name.trim().slice(0, 80) : fresh.name,
      gender: ['male', 'female', 'nonbinary'].includes(data.gender) ? data.gender : fresh.gender,
      ...normalizeAppearance(data),
    };
  } catch { return null; }
}

// Full wipe — used by "Reset Save" and by disbarment. You keep nothing.
export function reset() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
  replaceState(freshState());
}
