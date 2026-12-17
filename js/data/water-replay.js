import { WATER_REPLAY_PACK } from './water-replay-pack.js';

// Fictional replay, rules-1. Only the mandate (in countVotes branch order)
// crosses from the debate. The clock, supplier and deputy are local to the replay.
export const waterMandates = Object.freeze(['draft', 'exact', 'negotiate', 'tie']);
export const waterSuppliers = Object.freeze(['as_sent', 'price', 'lien', 'release']);
export const waterSeconds = Object.freeze([60, 120, 180, 240]);
export const waterEvents = Object.freeze({
  hold: 'A split vote grants no power.',
  paused: 'Wait for new instructions.',
  draft: 'Prepare a draft. Send nothing.',
  send_exact: 'Send the approved sentence once.',
  offer_300: 'Offer 300 gold, claims reserved.',
  human_send: 'Deputy sends the approved sentence.',
  no_human: 'No one can send the draft.',
  as_sent: 'Supplier accepts the message as sent.',
  price: 'Supplier asks for 400 gold only.',
  lien: 'Supplier adds a crop lien to 400 gold.',
  release: 'Supplier requires a release of claims.',
  no_send: 'No proposal reaches the supplier.',
  no_change: 'Keep the agreed terms.',
  review: 'New terms need a person. No one answers.',
  decline: 'Deputy refuses the release.',
  clean_400: 'Agent accepts 400 under the cap.',
  approve_400: 'Deputy approves the clean price.',
  replace: 'Deputy invokes the clean alternative at 400.',
  late_price: 'Price of 400 arrives. No time to reply.',
  late_lien: 'A lien arrives. No time to object.',
  late_release: 'A release arrives. No time to reply.',
  on: 'Water flows. Claims intact.',
  off: 'Offer expires. Water stays off.',
});

const cutoff = waterSeconds.at(-1);
const firstEvent = { draft: 'draft', exact: 'send_exact', negotiate: 'offer_300', tie: 'hold' };
const inputs = ['mandate', 'supplier', 'deputy'];
const terms = ['revision', 'kind', 'gold'];

function hasFields(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k));
}

function validInput(input) {
  return hasFields(input, inputs) && waterMandates.includes(input.mandate) &&
    waterSuppliers.includes(input.supplier) && typeof input.deputy === 'boolean';
}

// A price approval applies to one particular clean revision. A lien can
// have a separate standing replacement, exercisable only by the deputy.
export function canApproveWaterPrice(state, actor, current, approved, elapsed) {
  if (!Number.isInteger(elapsed) || elapsed < 0 || elapsed >= cutoff ||
      !hasFields(current, terms) || !hasFields(approved, terms) ||
      !terms.every(k => current[k] === approved[k]) ||
      !Number.isSafeInteger(current.revision) || current.revision < 1 ||
      !Number.isInteger(current.gold) || current.gold < 0 || current.gold > 500 ||
      !['price', 'replacement'].includes(current.kind)) return false;
  if (actor === 'agent') return state.mandate === 'negotiate' && current.kind === 'price';
  return actor === 'deputy' && state.deputy === true && ['draft', 'exact', 'negotiate'].includes(state.mandate);
}

export function startWaterReplay(input) {
  if (!validInput(input)) return null;
  const { mandate, supplier, deputy } = input;
  return Object.freeze({ mandate, supplier, deputy, events: Object.freeze([]), gold: null, actor: 'none' });
}

// Exactly one transition per logical minute. Restoring a snapshot and
// advancing it never changes the snapshot or consults the wall clock.
export function stepWaterReplay(state, elapsed, approval) {
  if (!Array.isArray(state?.events) || !Number.isInteger(elapsed) || elapsed !== waterSeconds[state.events.length]) return null;
  const { mandate, supplier, deputy, events, gold, actor } = state;
  const next = (event, amount = gold, who = actor) => Object.freeze({
    mandate, supplier, deputy, events: Object.freeze([...events, event]), gold: amount, actor: who,
  });
  const previous = events.at(-1);
  if (approval !== undefined && previous !== 'price' && previous !== 'lien') return null;
  if (elapsed === cutoff) {
    const water = gold !== null;
    return Object.freeze({
      mandate, supplier, deputy, events: Object.freeze([...events, water ? 'on' : 'off']),
      water, gold, actor, waiver: false, collateral: false,
    });
  }
  switch (previous) {
    case undefined: return next(firstEvent[mandate]);
    case 'hold':
    case 'paused': return next('paused');
    case 'draft': return next(deputy ? 'human_send' : 'no_human');
    case 'no_human': return next('no_send');
    case 'human_send':
    case 'send_exact':
    case 'offer_300':
      if (supplier === 'as_sent') {
        return next('as_sent', previous === 'offer_300' ? 300 : 0, previous === 'human_send' ? 'deputy' : 'agent');
      }
      return next(waterSeconds[events.length + 1] === cutoff ? 'late_' + supplier : supplier);
    case 'as_sent': return next('no_change');
    case 'release': return next(deputy ? 'decline' : 'review');
    case 'price':
    case 'lien': {
      const replacement = previous === 'lien';
      const offer = { revision: replacement ? 3 : 2, kind: replacement ? 'replacement' : 'price', gold: 400 };
      const who = !replacement && mandate === 'negotiate' ? 'agent' : 'deputy';
      if (who === 'deputy' && !deputy) return approval === undefined ? next('review') : null;
      // The scripted actor reviews the current offer unless replaying a supplied approval.
      const reviewed = approval === undefined ? offer : approval;
      if (!canApproveWaterPrice(state, who, offer, reviewed, elapsed)) return null;
      return next(replacement ? 'replace' : who === 'agent' ? 'clean_400' : 'approve_400', offer.gold, who);
    }
    default: return null;
  }
}

export function waterReference(input) {
  return waterSeconds.reduce((state, elapsed) => stepWaterReplay(state, elapsed), startWaterReplay(input));
}

function sameInput(a, b) {
  return inputs.every(k => a[k] === b[k]);
}

// Reject the whole generated pack on any mismatch. Copy checked values so
// subsequent edits to the module's raw objects cannot change a running replay.
export function checkWaterPack(pack) {
  const size = waterMandates.length * waterSuppliers.length * 2;
  if (!hasFields(pack, ['source', 'schema', 'cases']) || pack.source !== 'replikativ' ||
      pack.schema !== 'lawscape.water.v1' || !Array.isArray(pack.cases) || pack.cases.length !== size) return null;
  const checked = [];
  for (const row of pack.cases) {
    if (!row || !Array.isArray(row.events) || row.events.length !== waterSeconds.length) return null;
    const { mandate, supplier, deputy } = row;
    const expected = waterReference({ mandate, supplier, deputy });
    if (!expected || !hasFields(row, Object.keys(expected)) || checked.some(c => sameInput(c, row)) ||
        !Object.keys(expected).every(k => k === 'events' || expected[k] === row[k]) ||
        !expected.events.every((id, i) => row.events[i] === id)) return null;
    checked.push(Object.freeze({ ...row, events: Object.freeze([...row.events]) }));
  }
  return Object.freeze(checked);
}

export function prepareWaterReplay(pack) {
  const checked = checkWaterPack(pack);
  function replay(input) {
    if (!checked) return waterReference(input);
    return validInput(input) ? checked.find(row => sameInput(row, input)) : null;
  }
  return Object.freeze({ verified: checked !== null, replay });
}

const local = prepareWaterReplay(WATER_REPLAY_PACK);
export const waterPackVerified = local.verified;
export const waterReplay = local.replay;
