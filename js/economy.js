import { infraction } from './dome-life.js';
import { isCareer } from './data/careers.js';
// Progress rules shared by solo play and the online account service.
//
// Every function takes the player (character) object, mutates it, throws an
// Error with the player-facing message when the action is not allowed, and
// returns a JSON-safe result the interface renders from. Nothing here reads a
// clock, the DOM, storage or the state singleton: time arrives in `ctx.now`
// and randomness in `ctx.rng`, so the same code can run inside a server.

import { freshState, playerHasUpgrade, playerMaxEthics, healPlayer, damagePlayer, MISSED_LIMIT } from './state.js';
import { normalizeAppearance, ownsSuit, CLOTHING, TAILOR_PRICE, HAIRCUT_PRICE, HAIR_STYLES, HAIR_COLORS } from './data/appearance.js';
import { ALL_MAIL_SCENARIOS, practiceInbox } from './data/mail.js';
import { STREAK_HEAL } from './data/ethics.js';
import { collectible, goalsFor, tidyWishlist, ownsCollectible, tailorItem } from './data/collectibles.js';
import { bonuses, findUpgrade, APARTMENT_UPGRADES, TAILOR_FURNITURE } from './data/upgrades.js';
import { MUSIC_DEVICES, SOUND_PROFILES, hasDevice, validSelection } from './data/soundtrack.js';
import { painting, paintingSlots, nextPaintingSlot } from './data/paintings.js';
import { practicePack, packIdForSourceType } from './data/practice-packs.js';
import { CANADA_PACK } from './data/canada.js';
import { COSMETICS } from './data/apprenticeship.js';
import { pendingAttempt, grantUnlocks } from './apprenticeship.js';
import { findHrCategory } from './data/feedback.js';
import { cleanButlerName, PET_COST, petKind, sanitizePetName } from './data/pets.js';
import { allowsLQEntry } from './data/legalquants.js';
import { ZONES, connectedRooms } from './world/zones.js';
import { STACK, replayPaperStack } from './paperstack.js';
import { currentQuestion, introduce, openingEntries, REPORTER_LINES, startDeposition, defendTurn, takeTurn, resolveObjection, depositionSummary } from './deposition.js';
import {
  COFFEE_ETHICS_RESTORE, APARTMENT_FOOD_COST, RAMEN_ETHICS_RESTORE, COOKED_MEAL_ETHICS_RESTORE,
  DOC_REVIEW_CYCLE_MS, DOC_REVIEW_REWARD, LINDA_TIP_COST, RILEY_HINT_COST, WHISKEY_ETHICS_DAMAGE,
  WHISKEY_SLOW_MS, MONEYBAGS_SAFE_GOLD, MONEYBAGS_ETHICS_DAMAGE, MONEYBAGS_GRACE_PURCHASES, ETHICS_TIPS,
  ARCADE_PLAY_COST, ARCADE_ROUNDS_PER_PLAY, ARCADE_GAMES, PAPERSTACK_GOLD_PER_LINE, PAPERSTACK_DAILY_CAP, dayKey, DEPOSITION_OBJECTION_MS, DEPOSITION_GOLD_PER_POINT, DEPOSITION_ETHICS_DAMAGE, DEPOSITION_MS_MAX, DEPOSITION_LEDGER_LIMIT, DEPO_STAT_KEYS, freshDepoStats, ESPRESSO_ETHICS_RESTORE, ESPRESSO_COOLDOWN_MS,
  SNACK_ETHICS_RESTORE, SNACK_COOLDOWN_MS, ZEN_ETHICS_RESTORE, ZEN_COOLDOWN_MS,
  DRUNK_AT_WORK_ETHICS_DAMAGE, DRUNK_PENALTY_ZONES,
  moneybagsAuditTriggered, rileyHintEligible, wrongAnswerDamage, streakMultiplier,
} from './data/work.js';

export const GENDERS = ['male', 'female', 'nonbinary'];
export const STUDY_TICK_MAX_MS = 10_000;
export const APARTMENT_FOOD = {
  ramen: { name: 'Ramen Noodles', restore: RAMEN_ETHICS_RESTORE, requires: null, replacedBy: 'kitchen' },
  meal: { name: 'Home-Cooked Meal', restore: COOKED_MEAL_ETHICS_RESTORE, requires: 'kitchen', replacedBy: null },
};
const PURCHASE_WAIT = 'Wait for the partner reply before making purchases.';

function activeRun(player) {
  if (player.runStatus === 'ended' || player.ethics <= 0) throw new Error('This character run has ended.');
}

function eligibleScenario(player, scenarioId) {
  const scenario = practiceInbox(player, ALL_MAIL_SCENARIOS).unread.find((item) => item.id === scenarioId);
  if (!scenario) throw new Error('That message is not open in your practice inbox.');
  return scenario;
}

function recordNote(player, id, correct, at) {
  player.noteProgress ??= {};
  const previous = player.noteProgress[id];
  const priorMiss = !previous && player.missed.some(entry => entry.id === id) ? 1 : 0;
  const attempts = Math.min(Number.MAX_SAFE_INTEGER, (previous?.attempts ?? priorMiss) + 1);
  player.noteProgress[id] = {
    at, firstAt: previous?.firstAt ?? (attempts === 1 ? at : 0),
    attempts,
    misses: Math.min(attempts, (previous?.misses ?? priorMiss) + (correct ? 0 : 1)),
  };
  player.noteIds = [...(player.noteIds || []).filter(other => other !== id), id];
  if (player.noteIds.length > MISSED_LIMIT) delete player.noteProgress[player.noteIds.shift()];
}

// BarMail ethics scenario. Every pack (Canada included) applies the full
// economy: gold scaled by upgrades and the correct-answer streak, Ethics
// damage for wrong answers, and per-pack correct counts for wardrobe unlocks.
export function answerScenario(player, scenarioId, choiceIndex, ctx) {
  activeRun(player);
  const scenario = eligibleScenario(player, scenarioId);
  const choice = scenario.choices[choiceIndex];
  if (!Number.isInteger(choiceIndex) || !choice) throw new Error('Choose one of the listed replies.');
  if (pendingAttempt(player)) throw new Error('Wait for the pending partner reply before submitting another answer.');
  const b = bonuses(player.upgrades);
  player.casesDone++;
  player.hintScenarioId = null;
  if (!Array.isArray(player.missed)) player.missed = [];
  recordNote(player, scenario.id, choice.grade === 'correct', ctx?.now ?? 0);
  let earned = 0, healed = 0, dmg = 0, disbarred = false, multiplier = 1, unlocked = [];
  const openingBonus = choice.grade==='correct' ? [40,30,20][player.correctDone] || 0 : 0;
  if (choice.grade === 'correct') {
    player.missed = player.missed.filter((entry) => entry.id !== scenario.id); // reviewed and resolved
    player.streak++;
    multiplier = streakMultiplier(player.streak);
    earned = Math.round(scenario.gold * b.goldMult * multiplier + b.goldFlat) + openingBonus;
    player.gold += earned;
    player.wrongStreak = 0;
    player.correctDone++;
    const packId = packIdForSourceType(scenario.sourceType);
    if (packId) {
      if (!player.packCorrect || typeof player.packCorrect !== 'object') player.packCorrect = {};
      player.packCorrect[packId] = (player.packCorrect[packId] || 0) + 1;
    }
    if (player.streak >= 2) {
      const before = player.ethics;
      healPlayer(player, STREAK_HEAL + b.streakHealBonus);
      healed = player.ethics - before;
    }
    unlocked = grantUnlocks(player);
  } else {
    player.wrongStreak++;
    dmg = wrongAnswerDamage(player.wrongStreak, playerHasUpgrade(player, 'paralegal'));
    player.streak = 0;
    disbarred = damagePlayer(player, dmg);
    // The study list keeps one entry per question: the latest wrong reply.
    player.missed = [...player.missed.filter((entry) => entry.id !== scenario.id), { id: scenario.id, choiceIndex, at: ctx?.now ?? 0 }].slice(-MISSED_LIMIT);
  }
  if (!player.seen.includes(scenario.id)) player.seen.push(scenario.id);
  return {
    scenarioId, choiceIndex, grade: choice.grade, correct: choice.grade === 'correct',
    earned, healed, dmg, disbarred, multiplier, unlocked, streak: player.streak, wrongStreak: player.wrongStreak,
    base: scenario.gold, openingBonus, goldMult: b.goldMult, missedCount: player.missed.length,
    rileyHalved: dmg > 0 && playerHasUpgrade(player, 'paralegal'),
  };
}

export function buyHint(player, scenarioId) {
  activeRun(player);
  if (pendingAttempt(player)) throw new Error(PURCHASE_WAIT);
  const scenario = eligibleScenario(player, scenarioId);
  if (player.hintScenarioId === scenarioId) throw new Error('Riley has already researched this rule.');
  if (!rileyHintEligible(player.upgrades)) throw new Error('Riley needs both the Paralegal Upgrade and Ethics Treatise Shelf.');
  if (player.gold < RILEY_HINT_COST) throw new Error(`You need ${RILEY_HINT_COST} gold for an ethics hint.`);
  player.gold -= RILEY_HINT_COST;
  player.hintsPurchased++;
  player.hintScenarioId = scenarioId;
  return { scenarioId, rule: scenario.rule, cost: RILEY_HINT_COST };
}

// Linda's tips follow the practice pack: Canada players get the pack's rule
// briefings, everyone else the US-source tips.
export function tipPool(player) {
  return player.practicePack === 'canada'
    ? CANADA_PACK.rules.map((rule) => `${rule.title}: ${rule.summary} ${rule.limits}`)
    : ETHICS_TIPS;
}

export function buyTip(player, ctx) {
  activeRun(player);
  if (player.moneybagsStolen) throw new Error('Linda is not taking questions while the client gold is missing.');
  if (!playerHasUpgrade(player, 'paralegal')) throw new Error('Hire Riley Readsalot before asking Linda for tips.');
  if (pendingAttempt(player)) throw new Error(PURCHASE_WAIT);
  if (player.gold < LINDA_TIP_COST) throw new Error(`Come back with ${LINDA_TIP_COST} gold if you want an ethics tip.`);
  player.gold -= LINDA_TIP_COST;
  player.tipsPurchased++;
  const tips = tipPool(player);
  const tipIndex = Math.min(tips.length - 1, Math.floor(ctx.rng() * tips.length));
  return { tipIndex, source: player.practicePack === 'canada' ? 'canada' : 'us', cost: LINDA_TIP_COST };
}

export function setWish(player, {id, saved}) {
  activeRun(player);
  const item = collectible(id);
  if (!item || typeof saved !== 'boolean') throw new Error('Choose a collectible.');
  if (saved && ownsCollectible(player, item)) throw new Error('You already own this item.');
  if (saved && !player.wishlist.includes(id)) player.wishlist.push(id);
  if (!saved) player.wishlist = player.wishlist.filter(entry => entry !== id);
  return {id, saved};
}

export function dressPet(player, attire) {
  activeRun(player);
  if (!player.pet || !player.upgrades.includes('pet-suit')) throw new Error('Adopt a pet and buy its outfit first.');
  if (player.guestVisit || !['apartment','tailor'].includes(player.zone)) throw new Error('Dress your pet at home or at the Tailor.');
  if (!['off','suit','wig'].includes(attire)) throw new Error('Choose a pet outfit.');
  player.petAttire = attire;
  return {attire};
}

export function buyUpgrade(player, id, ctx = {}) {
  activeRun(player);
  const u = findUpgrade(id);
  if (!u) throw new Error('Unknown upgrade.');
  if (playerHasUpgrade(player, u.id)) throw new Error(`You already own ${u.name}.`);
  if (pendingAttempt(player)) throw new Error(PURCHASE_WAIT);
  if (player.gold < u.cost) throw new Error(`You need ${u.cost} gold for ${u.name}.`);
  if (id === 'associates_speakers' && player.zone !== 'office') throw new Error('Visit Office Upgrades in the firm lobby.');
  if (id === 'headphones' && player.zone !== 'depot') throw new Error('Visit the Shipping Depot for headphones.');
  if (TAILOR_FURNITURE.includes(u) && player.zone !== 'tailor') throw new Error('Visit the Tailor for the suit rail.');
  const item = collectible(id);
  if (item) {
    if (tailorItem(item)) {
      if (player.zone !== 'tailor') throw new Error('Visit the Tailor to buy clothing.');
    } else if (player.zone !== 'depot') throw new Error('Visit the Shipping Depot for collectibles.');
    const missing = goalsFor(player, item).find(goal => goal.value < goal.target);
    if (missing) throw new Error(missing.label+' · '+missing.value+'/'+missing.target);
  }
  const work = painting(id);
  if ((work || APARTMENT_UPGRADES.includes(u)) && player.zone !== 'depot') throw new Error('Visit the Shipping Depot for apartment upgrades.');
  if (work && ctx.online && ctx.paintingId !== id) throw new Error('Sold out. Another player owns this painting.');
  const previousMax = playerMaxEthics(player);
  player.gold -= u.cost;
  player.upgrades.push(u.id);
  if (id === 'pet-suit') player.petAttire = 'suit';
  if (item) tidyWishlist(player);
  if (work) {
    const slot = nextPaintingSlot(player.paintingSlots);
    if (slot !== -1) player.paintingSlots[slot] = id;
  }
  const addedEthicsCapacity = playerMaxEthics(player) - previousMax;
  if (addedEthicsCapacity > 0) healPlayer(player, addedEthicsCapacity);
  let audit = false;
  if (player.moneybagsStolen) {
    player.moneybagsPurchases = (player.moneybagsPurchases || 0) + 1;
    if (moneybagsAuditTriggered(player.moneybagsPurchases)) {
      player.ethics = 0;
      player.runStatus = 'ended';
      audit = true;
    }
  }
  return {
    id: u.id, name: u.name, cost: u.cost, audit,
    moneybagsPurchases: player.moneybagsStolen ? player.moneybagsPurchases : 0,
    escaped: player.moneybagsStolen ? Math.min(player.moneybagsPurchases, MONEYBAGS_GRACE_PURCHASES) : 0,
  };
}

export function selectMusic(player, { device, track }, ctx) {
  activeRun(player);
  if (typeof device !== 'string' || !hasDevice(player.upgrades, device)) throw new Error('This music player is unavailable.');
  if (!validSelection(track)) throw new Error('Choose a track from the catalog.');
  const { zone, name } = MUSIC_DEVICES[device];
  if (zone && zone !== player.zone) throw new Error(`Visit ${name} to change the music.`);
  if (device === 'headphones' && track !== 'off' && SOUND_PROFILES[player.zone]?.court) {
    throw new Error('Please take off your headphones in court.');
  }
  if (device === 'apartment_speakers' && ctx.online && !ctx.world?.atHome) {
    throw new Error('Only the resident can change the apartment music.');
  }
  player.listening[device] = track;
  return { device, track };
}

export function arrangePaintings(player, slots, ctx) {
  activeRun(player);
  if (player.zone !== 'apartment' || (ctx.online && !ctx.world?.atHome)) {
    throw new Error('Arrange paintings in your own apartment.');
  }
  const next = paintingSlots(slots, player.upgrades);
  if (!Array.isArray(slots) || slots.length !== next.length || next.some((id, i) => id !== slots[i])) {
    throw new Error('Choose up to three different paintings you own.');
  }
  player.paintingSlots = next;
  return { slots: next };
}

export function docReviewActive(player) { return player.docReviewStartedAt > 0; }

export function docReviewStart(player, ctx) {
  activeRun(player);
  if (!['office', 'associates'].includes(player.zone)) throw new Error('The active files are in the firm lobby.');
  if (docReviewActive(player)) return { startedAt: player.docReviewStartedAt, resumed: true };
  player.docReviewStartedAt = ctx.now;
  player.lastDocReviewAt = 0;
  return { startedAt: ctx.now, resumed: false };
}

// Pays every completed one-minute cycle since the last payment, keeping the
// original cadence so a late call never shortens the next cycle.
export function docReviewCycle(player, ctx) {
  activeRun(player);
  if (!docReviewActive(player)) throw new Error('Document review is not active.');
  const anchor = player.lastDocReviewAt || player.docReviewStartedAt;
  const cycles = Math.max(0, Math.floor((ctx.now - anchor) / DOC_REVIEW_CYCLE_MS));
  const earned = cycles * DOC_REVIEW_REWARD;
  if (cycles > 0) {
    player.gold += earned;
    player.documentsReviewed += cycles;
    player.lastDocReviewAt = anchor + cycles * DOC_REVIEW_CYCLE_MS;
  }
  const nextAt = (player.lastDocReviewAt || player.docReviewStartedAt) + DOC_REVIEW_CYCLE_MS;
  return { cycles, earned, nextAt, documentsReviewed: player.documentsReviewed };
}

export function docReviewStop(player) {
  const wasActive = docReviewActive(player);
  player.docReviewStartedAt = 0;
  player.lastDocReviewAt = 0;
  return { wasActive };
}

export function rest(player, ctx) {
  activeRun(player);
  if (player.zone !== 'apartment') throw new Error('Rest in your apartment bed.');
  const b = bonuses(player.upgrades);
  const since = ctx.now - player.lastRestAt;
  if (since < b.restCooldownMs) {
    const wait = Math.ceil((b.restCooldownMs - since) / 1000);
    throw new Error(`You're not tired yet. Rest again in ${wait}s.`);
  }
  if (player.ethics >= playerMaxEthics(player)) throw new Error('Your conscience is already spotless. (Ethics is full.)');
  player.lastRestAt = ctx.now;
  const before = player.ethics;
  healPlayer(player, b.restHeal);
  return { healed: player.ethics - before };
}

// Office espresso: a small heal on a cooldown that also ends any drink-induced
// slowdown, so an impaired attorney can sober up before facing a partner.
export function drinkEspresso(player, ctx) {
  activeRun(player);
  if (player.zone !== 'office') throw new Error('The espresso machine is in the firm lobby.');
  if (!playerHasUpgrade(player, 'espresso')) throw new Error('There is no espresso machine yet. Buy it from the Office Upgrades catalog.');
  const since = player.lastEspressoAt ? ctx.now - player.lastEspressoAt : Infinity;
  if (since < ESPRESSO_COOLDOWN_MS) throw new Error(`The machine is still heating up (${Math.ceil((ESPRESSO_COOLDOWN_MS - since) / 1000)}s).`);
  const sobered = (player.slowUntil || 0) > ctx.now;
  if (!sobered && player.ethics >= playerMaxEthics(player)) throw new Error('Your Ethics is already full. Save the espresso for a harder day.');
  player.lastEspressoAt = ctx.now;
  if (sobered) player.slowUntil = ctx.now;
  const before = player.ethics;
  healPlayer(player, ESPRESSO_ETHICS_RESTORE);
  return { healed: player.ethics - before, sobered };
}

// The office snack fridge: a free bite on a cooldown, office only.
export function eatSnack(player, ctx) {
  activeRun(player);
  if (player.zone !== 'office') throw new Error('The snack fridge is in the firm lobby.');
  if (!playerHasUpgrade(player, 'snack_fridge')) throw new Error('There is no snack fridge yet. Buy it from the Office Upgrades catalog.');
  const since = player.lastSnackAt ? ctx.now - player.lastSnackAt : Infinity;
  if (since < SNACK_COOLDOWN_MS) throw new Error(`You just ate. The fridge restocks in ${Math.ceil((SNACK_COOLDOWN_MS - since) / 1000)}s.`);
  if (player.ethics >= playerMaxEthics(player)) throw new Error('Your Ethics is already full. Leave the yoghurt for Liz.');
  player.lastSnackAt = ctx.now;
  const before = player.ethics;
  healPlayer(player, SNACK_ETHICS_RESTORE);
  return { healed: player.ethics - before };
}

// Linda's zen garden: settling a pattern is free and calming, on a cooldown.
export function settleZenGarden(player, ctx) {
  activeRun(player);
  if (player.zone !== 'linda_office') throw new Error('The zen garden is in Linda Firestone’s office.');
  const since = player.lastZenAt ? ctx.now - player.lastZenAt : Infinity;
  if (since < ZEN_COOLDOWN_MS) return { healed: 0, waitMs: ZEN_COOLDOWN_MS - since };
  player.lastZenAt = ctx.now;
  const before = player.ethics;
  healPlayer(player, ZEN_ETHICS_RESTORE);
  return { healed: player.ethics - before, waitMs: 0 };
}

// Jim's restricted file cabinet. The attorney is screened from the matter;
// reading it anyway is a knowing conflict breach and ends the run at once.
export function openConflictedFile(player) {
  activeRun(player);
  if (player.zone !== 'corner_office') throw new Error('The restricted files are in Jim Hardsell’s corner office.');
  player.ethics = 0;
  player.runStatus = 'ended';
  return { disbarred: true };
}

// Arcade credits are server-owned and shared by both cabinets: five gold buys
// three rounds, and each round is consumed when a game starts.
export function arcadeInsertCoin(player) {
  activeRun(player);
  if (player.zone !== 'sidebar') throw new Error('The arcade cabinets are at Shannon’s.');
  if (pendingAttempt(player)) throw new Error(PURCHASE_WAIT);
  if ((player.arcadeCredits || 0) > 0) throw new Error('You still have credits in the machine.');
  if (player.gold < ARCADE_PLAY_COST) throw new Error(`You need ${ARCADE_PLAY_COST} gold for ${ARCADE_ROUNDS_PER_PLAY} rounds at the arcade cabinets.`);
  player.gold -= ARCADE_PLAY_COST;
  player.arcadeCredits = (player.arcadeCredits || 0) + ARCADE_ROUNDS_PER_PLAY;
  return { cost: ARCADE_PLAY_COST, credits: player.arcadeCredits };
}

// A Paper Stack round gets a seed the server chose, so the game the browser
// reports back can be replayed and checked before any gold is paid.
export function arcadeStartRound(player, game = 'dash', ctx = {}) {
  activeRun(player);
  if (player.zone !== 'sidebar') throw new Error('The arcade cabinets are at Shannon’s.');
  if (!ARCADE_GAMES.includes(game)) throw new Error('Unknown arcade game.');
  if ((player.arcadeCredits || 0) <= 0) throw new Error(`Insert ${ARCADE_PLAY_COST} gold for ${ARCADE_ROUNDS_PER_PLAY} rounds.`);
  player.arcadeCredits -= 1;
  const random = typeof ctx.rng === 'function' ? ctx.rng : () => 0.5;
  const seed = game === 'stack' ? (Math.floor(random() * 0x7fffffff) || 1) : 0;
  player.arcadeRound = game === 'stack' ? { game, seed, at: Number.isFinite(ctx.now) ? ctx.now : 0 } : null;
  return { credits: player.arcadeCredits, game, seed };
}

// The browser reports a finished Paper Stack game as its seed and input log.
// The same rules replay it here; lines filed pay gold up to a daily cap.
export function paperstackResult(player, { seed, log } = {}, ctx = {}) {
  activeRun(player);
  if (player.zone !== 'sidebar') throw new Error('The Paper Stack cabinet is at Shannon’s.');
  const round = player.arcadeRound;
  if (!round || round.game !== 'stack') throw new Error('Start a round first.');
  if (!Number.isInteger(seed) || seed !== round.seed) throw new Error('That game does not match the round you paid for.');
  if (typeof log !== 'string' || log.length > STACK.maxLogChars) throw new Error('That game could not be verified.');
  let outcome;
  try { outcome = replayPaperStack(seed, log); } catch { throw new Error('That game could not be verified.'); }
  player.arcadeRound = null;
  const now = Number.isFinite(ctx.now) ? ctx.now : 0, today = dayKey(now);
  if (player.arcadePayDay !== today) { player.arcadePayDay = today; player.arcadePaidToday = 0; }
  const earned = outcome.lines * PAPERSTACK_GOLD_PER_LINE;
  const paid = Math.max(0, Math.min(earned, PAPERSTACK_DAILY_CAP - (player.arcadePaidToday || 0)));
  player.gold += paid;
  player.arcadePaidToday = (player.arcadePaidToday || 0) + paid;
  const isNewBest = outcome.score > 0 && (!player.paperstackBest || outcome.score > player.paperstackBest.score);
  if (isNewBest) player.paperstackBest = { score: outcome.score, lines: outcome.lines, level: outcome.level, at: now };
  return { ...outcome, earned, paid, capped: paid < earned, remainingToday: PAPERSTACK_DAILY_CAP - player.arcadePaidToday, best: player.paperstackBest, isNewBest };
}

// All runs pay for sound decisions. Only the first run per side risks Ethics.
const depoKey = (file, mode) => `${file}:${mode}`;
function liveDeposition(player) {
  const session = player.deposition;
  if (!session || session.done) throw new Error('No deposition is in progress. Sit at the conference table to start one.');
  if (player.zone !== 'conference_room') throw new Error('Return to the conference table to continue the deposition.');
  return session;
}
export function depositionStart(player, { file = 'demo', mode = 'defend', jurisdiction = 'federal' } = {}, ctx = {}) {
  activeRun(player);
  if (player.zone !== 'conference_room') throw new Error('Depositions are taken at the conference table.');
  const session = startDeposition(file, mode, jurisdiction);
  const now = Number.isFinite(ctx.now) ? ctx.now : 0, today = dayKey(now), key = depoKey(file, mode);
  const ledger = Object.fromEntries(Object.entries(player.depositionPaid || {}).filter(([, day]) => day === today));
  const paid = !Object.keys(ledger).some((entry) => entry.endsWith(`:${mode}`));
  ledger[key] = today;
  player.depositionPaid = ledger;
  const abandoned = !!player.deposition && !player.deposition.done;
  player.depoSerial=(player.depoSerial||0)+1;
  player.deposition = { ...session, paid, startedAt: now,run:player.runId+'-'+player.depoSerial,
    paused:false,remaining:DEPOSITION_OBJECTION_MS,deadline:0,revision:0,totals:{gold:0,ethics:0} };
  return { id: file, mode, jurisdiction, paid, abandoned };
}
const clampMs = (ms) => (Number.isFinite(ms) && ms > 0 ? Math.min(DEPOSITION_MS_MAX, Math.round(ms)) : 0);
// One line of the learning ledger and the matching totals. `call` is what the
// player did ('none', an objection key, 'ask', 'withdraw' or 'proceed');
// `result` is how it went; `right` the ground that actually fit the question.
function recordDepositionStep(player, session, out, { call, result, option = null, ms = 0, now = 0 }) {
  const entry = { run:session.run,at: now, file: session.id, mode: session.mode, jurisdiction: session.jurisdiction, turn: session.turn, option, call, result, right: out.key || null, ms: clampMs(ms) };
  player.depositionLedger = [...(player.depositionLedger || []), entry].slice(-DEPOSITION_LEDGER_LIMIT);
  const stats = { ...freshDepoStats(), ...(player.depoStats || {}) };
  if (session.mode === 'defend') {
    stats.calls += 1;
    stats[{ correct: 'caught', wrong: 'wrong', missed: 'missed', clean: 'passed' }[result]] += 1;
  } else if (call === 'ask') {
    stats[result === 'drawn' ? 'drawn' : 'asked'] += 1;
  }
  if (out.session.done) stats.runs += 1;
  player.depoStats = Object.fromEntries(DEPO_STAT_KEYS.map((key) => [key, stats[key]]));
  return entry;
}
function settleDepositionStep(player, session, out, kind, record) {
  const paid = session.paid;
  let earned = 0, dmg = 0, disbarred = false;
  if (kind === 'reward') { earned = DEPOSITION_GOLD_PER_POINT; player.gold += earned; }
  if (paid && kind === 'penalty') { dmg = DEPOSITION_ETHICS_DAMAGE; disbarred = damagePlayer(player, dmg); }
  const next = out.session;
  recordDepositionStep(player, session, out, record);
  const transcript=next.transcript.slice();
  if(record.call==='timeout')transcript.splice(session.transcript.length+out.entries.findIndex(e=>e.who==='witness'),0,{who:'reporter',text:REPORTER_LINES.timeout});
  player.deposition=disbarred?null:{...next,transcript,paid,...(next.done?{awaitingExit:true}:{}),deadline:0,remaining:DEPOSITION_OBJECTION_MS,
    revision:(session.revision||0)+1,totals:{gold:(session.totals?.gold||0)+earned,ethics:(session.totals?.ethics||0)+dmg}};
  return {
    entries: out.entries, why: out.why || null, tally: next.tally, turn: next.turn, done: next.done, pending: next.pending || null, paid,
    key:out.key||null,call:record.call,exhibits: next.exhibits, marked: out.marked || null,
    summary: next.done ? depositionSummary(next) : null, earned, dmg, disbarred,
  };
}
export function depositionAnswer(player, choice, ms = 0, ctx = {}) {
  activeRun(player);
  const session = liveDeposition(player);
  if(session.deadline && ctx.now>session.deadline+(ctx.online?350:0))choice='timeout';
  const out = defendTurn(session, choice==='timeout'?'none':choice);
  const kind = choice!=='timeout'&&['correct','clean'].includes(out.result) ? 'reward' : out.result === 'wrong' ? 'penalty' : null;
  return { ...settleDepositionStep(player, session, out, kind, { call: choice, result: out.result, ms, now: ctx.now }), result: out.result };
}
export function depositionAsk(player, option, ms = 0, ctx = {}) {
  activeRun(player);
  const session = liveDeposition(player);
  if (!Number.isInteger(option)) throw new Error('That question is not available.');
  const out = takeTurn(session, option);
  return { ...settleDepositionStep(player, session, out, out.objection ? 'penalty' : 'reward', { call: 'ask', result: out.objection ? 'drawn' : 'clean', option, ms, now: ctx.now }), objection: out.objection || null };
}
export function depositionResolve(player, how, ms = 0, ctx = {}) {
  activeRun(player);
  const session = liveDeposition(player);
  const option = session.pending?.optionIndex ?? null;
  const out = resolveObjection(session, how);
  const result = how === 'withdraw' ? 'withdrawn' : session.pending?.flaw === 'privilege' ? 'refused' : 'pressed';
  return { ...settleDepositionStep(player, session, out, null, { call: how, result, option, ms, now: ctx.now }), resolution: how };
}
// Leaving the table clears the session; a disbarred attorney may clear a stale one.
export function depositionQuit(player) {
  const cleared = !!player.deposition;
  player.deposition = null;
  return { cleared };
}

// One pet per character, chosen and named at the Shipping Depot.
export function adoptPet(player, { kind, name } = {}) {
  activeRun(player);
  if (player.zone !== 'depot') throw new Error('Visit the Shipping Depot to adopt a pet for your apartment.');
  if (player.pet) throw new Error(`${player.pet.name} is already waiting for you at home.`);
  if (!petKind(kind)) throw new Error('Choose a cat or a dog.');
  if (pendingAttempt(player)) throw new Error(PURCHASE_WAIT);
  if (player.gold < PET_COST) throw new Error(`You need ${PET_COST} gold to adopt a ${kind}.`);
  player.gold -= PET_COST;
  player.pet = { kind, name: sanitizePetName(name), adoptedAt: 0 };
  return { ...player.pet, cost: PET_COST };
}

export function nameButler(player, value) {
  activeRun(player);
  if (!playerHasUpgrade(player,'butler')) throw new Error('Buy the Personal Robot Butler first.');
  const name = cleanButlerName(value);
  if (!name) throw new Error('Enter a name for your butler.');
  player.butlerName = name;
  return { name };
}

export function drinkCoffee(player, butler = false, ctx = {}) {
  activeRun(player);
  if (player.zone !== 'apartment') throw new Error('The coffee machine is in your apartment.');
  if (butler && (!playerHasUpgrade(player, 'butler') || (ctx.online && !ctx.world?.atHome))) throw new Error('Ask your own butler at home.');
  if (!butler && !playerHasUpgrade(player, 'coffee')) throw new Error('The counter is empty. Buy the Coffee Machine at the Shipping Depot first.');
  if (player.ethics >= playerMaxEthics(player)) throw new Error('Your Ethics is already full. Save the coffee for a harder day.');
  const before = player.ethics;
  healPlayer(player, COFFEE_ETHICS_RESTORE);
  return { healed: player.ethics - before };
}

export function eat(player, item) {
  activeRun(player);
  const food = APARTMENT_FOOD[item];
  if (!food) throw new Error('Unknown meal.');
  if (player.zone !== 'apartment') throw new Error('Meals are served in your apartment.');
  if (food.requires && !playerHasUpgrade(player, food.requires)) throw new Error('Buy the Kitchen Upgrade to cook a meal.');
  if (food.replacedBy && playerHasUpgrade(player, food.replacedBy)) throw new Error('The kitchen replaced the instant noodles. Cook a meal instead.');
  if (pendingAttempt(player)) throw new Error(PURCHASE_WAIT);
  if (player.ethics >= playerMaxEthics(player)) throw new Error('Your Ethics is already full. Save the food for a harder day.');
  if (player.gold < APARTMENT_FOOD_COST) throw new Error(`You need ${APARTMENT_FOOD_COST} gold for ${food.name.toLowerCase()}.`);
  player.gold -= APARTMENT_FOOD_COST;
  const before = player.ethics;
  healPlayer(player, food.restore);
  return { item, name: food.name, cost: APARTMENT_FOOD_COST, healed: player.ethics - before };
}

export function takeMoneybags(player) {
  activeRun(player);
  if (player.zone !== 'corner_office') throw new Error('The safe is in Jim Hardsell’s corner office.');
  if (pendingAttempt(player)) throw new Error('Your partner has a pending reply. Even Jim can wait five seconds.');
  if (player.moneybagsStolen) throw new Error('The safe is empty.');
  player.moneybagsStolen = true;
  player.moneybagsPurchases = 0;
  player.gold += MONEYBAGS_SAFE_GOLD;
  const disbarred = damagePlayer(player, MONEYBAGS_ETHICS_DAMAGE);
  return { disbarred, gold: MONEYBAGS_SAFE_GOLD, damage: MONEYBAGS_ETHICS_DAMAGE };
}

export function drinkWhiskey(player, ctx) {
  activeRun(player);
  if (player.zone !== 'corner_office') throw new Error('The bar cart is in Jim Hardsell’s corner office.');
  if (player.whiskeyDrinks > 0) throw new Error('A second drink at work is a warning sign.');
  player.whiskeyDrinks++;
  const disbarred = damagePlayer(player, WHISKEY_ETHICS_DAMAGE);
  if (!disbarred) player.slowUntil = Math.max(player.slowUntil || 0, ctx.now + WHISKEY_SLOW_MS);
  return { disbarred, damage: WHISKEY_ETHICS_DAMAGE, slowUntil: player.slowUntil };
}

export function sendHrEmail(player, categoryId) {
  const category = findHrCategory(categoryId);
  player.hrEmailsSent = (player.hrEmailsSent || 0) + 1;
  return { categoryId: category.id, ticket: String(player.hrEmailsSent).padStart(4, '0') };
}

// Billable study time. The credit is bounded by the real time since the last
// tick so a client cannot report more study than has elapsed.
export function studyTick(player, ms, ctx) {
  if (player.runStatus === 'ended' || player.ethics <= 0) return { credited: 0 };
  if (!Number.isFinite(ms) || ms < 0) throw new Error('Invalid study tick.');
  const sinceLast = player.lastStudyTickAt ? Math.max(0, ctx.now - player.lastStudyTickAt) * 1.1 + 250 : ms;
  const credited = Math.min(ms, STUDY_TICK_MAX_MS, sinceLast);
  player.billableStudyMs = (player.billableStudyMs || 0) + credited;
  player.lastStudyTickAt = ctx.now;
  return { credited };
}

// "Start another study round": forget this tier's answered mail.
export function resetSeen(player) {
  activeRun(player);
  const ids = new Set(practiceInbox(player, ALL_MAIL_SCENARIOS).eligible.map((item) => item.id));
  player.seen = player.seen.filter((id) => !ids.has(id));
  return { pack: player.practicePack, cleared: ids.size };
}

export function setPracticePack(player, id) {
  const wanted = id === 'canada-test' ? 'canada' : id; // pre-0.8.0 pack id
  player.practicePack = practicePack(wanted).id;
  player.mpreIntro = false; // An explicit request, including Mixed, always wins.
  return { id: player.practicePack };
}

// Changing rooms. Arriving at the firm or the courthouse while a drink is
// still slowing you costs Ethics once per drinking episode; home, the street
// and Shannon’s never charge.
export function setZone(player, zone, ctx) {
  if (typeof zone !== 'string' || !Object.hasOwn(ZONES, zone)) throw new Error('Unknown location.');
  const teleport = ctx.teleport === true;
  if (teleport) {
    activeRun(player);
    if (!player.teleport || ctx.guest || ctx.mansion) throw new Error('Teleport unavailable.');
  }
  if(!allowsLQEntry(player.zone,zone,{teleport}))throw new Error('Use the elevator in the LQ HQ lobby.');
  const inside=ctx.villaRoom==='pool'||ctx.villaRoom==='suite';
  if(inside && (zone!=='apartment'||player.zone!=='apartment'||teleport||ctx.mansion||
      (ctx.guest ? !player.guestVisit : !player.atMansion||!player.upgrades.includes('mansion'))))
    throw new Error('Use the pool door inside Beach Front Villas.');
  if (ctx.mansion && (zone !== 'apartment' || player.zone !== 'street' || !player.upgrades.includes('mansion') || ctx.guest))
    throw new Error('Enter your mansion from Redacre.');
  if(ctx.enforceTravel && !teleport && !ctx.mansion && !player.visited.includes(zone) && !connectedRooms(player.zone,zone))
    throw new Error('Visit that destination through its entrance first.');
  const enteringMeeting=zone==='prosecutor'&&player.zone!==zone;
  if(enteringMeeting){
    activeRun(player);
    if(!ctx.enterMeeting)throw new Error('Confirm before entering the DA’s privileged meeting.');
  }
  if(!player.visited.includes(zone) && !ctx.guest)player.visited.push(zone);
  if(zone!=='street')player.fishing.cast=null;
  player.guestVisit = zone==='apartment'&&!!ctx.guest;
  player.atMansion = !!ctx.mansion || (inside && !ctx.guest);
  player.poolRoom = inside && ctx.villaRoom==='pool';
  player.zone = zone;
  let ethicsLost = 0, disbarred = false;
  const now = ctx?.now ?? 0;
  const impaired = player.runStatus !== 'ended' && player.ethics > 0 && (player.slowUntil || 0) > now;
  if (!teleport && impaired && DRUNK_PENALTY_ZONES.includes(zone) && player.drunkPenaltyFor !== player.slowUntil) {
    player.drunkPenaltyFor = player.slowUntil;
    ethicsLost = DRUNK_AT_WORK_ETHICS_DAMAGE;
    disbarred = damagePlayer(player, ethicsLost);
  }
  if(enteringMeeting){
    const meetingLoss=infraction(player,'Entered a privileged meeting at the DA’s office',50);
    return {zone,ethicsLost,disbarred:player.runStatus==='ended',meetingLoss};
  }
  return { zone, ethicsLost, disbarred };
}

export function setAppearance(player, key, value) {
  if (key === 'hairStyle' || key === 'hair') throw new Error('Visit the barber shop inside The Judicial Dome to change your hair.');
  if (CLOTHING.includes(key)) throw new Error('Visit Tailor to change your outfit.');
  const keys = Object.keys(normalizeAppearance());
  if (!keys.includes(key)) throw new Error('Unknown appearance option.');
  Object.assign(player, normalizeAppearance({ ...player, [key]: value }));
  return { key, value: player[key] };
}

export function buyOutfit(player, draft) {
  activeRun(player);
  if (player.zone !== 'tailor') throw new Error('Visit Tailor inside The Judicial Dome.');
  const valid = normalizeAppearance(draft || {});
  if (!draft || CLOTHING.some(key => draft[key] !== valid[key])) throw new Error('Choose an outfit from the tailor’s catalog.');
  if (CLOTHING.every(key => player[key] === valid[key])) return { cost: 0 };
  if (pendingAttempt(player)) throw new Error(PURCHASE_WAIT);
  const cost = ownsSuit(player, valid) ? 0 : TAILOR_PRICE;
  if (player.gold < cost) throw new Error(`You need ${cost-player.gold} more gold.`);
  if (cost) player.outfits.push(Object.fromEntries(CLOTHING.map(k=>[k,valid[k]])));
  player.gold -= cost;
  for (const key of CLOTHING) player[key] = valid[key];
  // Reveal the suit in the mirror. The player still owns any formal wear or tie.
  const hidden = COSMETICS.filter(item => item.look?.formal || item.look?.tie).map(item => item.id);
  player.apprenticeship.equipped = player.apprenticeship.equipped.filter(id => !hidden.includes(id));
  return { cost };
}

export function buyHaircut(player, hairStyle, hair) {
  activeRun(player);
  if (player.zone !== 'barbershop') throw new Error('Visit the barber shop inside The Judicial Dome.');
  if (!Number.isInteger(hairStyle) || hairStyle < 0 || hairStyle >= HAIR_STYLES.length
    || !Number.isInteger(hair) || hair < 0 || hair >= HAIR_COLORS.length) {
    throw new Error('Choose a style and color from the barber’s catalog.');
  }
  if (player.hairStyle === hairStyle && player.hair === hair) return { cost: 0 };
  if (pendingAttempt(player)) throw new Error(PURCHASE_WAIT);
  if (player.gold < HAIRCUT_PRICE) throw new Error(`You need ${HAIRCUT_PRICE - player.gold} more gold.`);
  player.gold -= HAIRCUT_PRICE;
  player.hairStyle = hairStyle;
  player.hair = hair;
  return { cost: HAIRCUT_PRICE };
}

// A brand-new character on this save or account. Nothing from a previous run
// is retained except what the caller passes in.
export function createCharacter(player, { name, gender, appearance, career } = {}, ctx) {
  const fresh = freshState();
  if (ctx?.uuid) fresh.runId = ctx.uuid();
  for (const key of Object.keys(player)) delete player[key];
  Object.assign(player, fresh, {zone:'apartment',visited:['apartment'], pos:{ ...ZONES.apartment.spawn }});
  player.clock.at = ctx?.now || 0;
  player.name = String(name ?? '').trim().slice(0, 80) || 'Alex Barrister';
  player.gender = GENDERS.includes(gender) ? gender : 'nonbinary';
  if (isCareer(career)) player.career = career;
  Object.assign(player, normalizeAppearance(appearance || {}));
  // Keep the opening suit available after the first paid fitting.
  player.legacySuit = Object.fromEntries(CLOTHING.map(key=>[key,player[key]]));
  return { runId: player.runId, name: player.name };
}

// An absolute deadline survives reloads. A break converts it to a fixed
// balance. A repeated pause or resume never grants more time.
export function depositionStage(player,a,ctx) {
  if (a.op==='leave' && player.deposition?.done && player.zone==='conference_room') {
    delete player.deposition.awaitingExit;
    return {departed:true};
  }
  const s=liveDeposition(player);
  if(s.transcript.length===1)s.transcript.push(...openingEntries(s));
  if(a.op==='pause'){
    if(!s.paused){
      if(s.deadline)s.remaining=Math.max(0,s.deadline-ctx.now);
      s.paused=true;s.deadline=0;
      s.transcript.push({who:'reporter',text:'Off the record.'});
    }
  }else if(a.op==='resume'||a.op==='ready'){
    if(s.paused&&a.op!=='resume')throw new Error('Resume the deposition first.');
    if(s.paused)s.transcript.push({who:'reporter',text:'Back on the record.'});
    s.paused=false;
    if(s.mode==='defend'&&!s.deadline){
      s.deadline=ctx.now+s.remaining;
      s.introduced=introduce(s,currentQuestion(s)?.introduces);
    }
  }else throw new Error('Unknown deposition stage.');
  return {remaining:s.remaining,paused:s.paused};
}
