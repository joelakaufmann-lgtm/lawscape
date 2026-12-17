// Action dispatcher shared by solo play and the online account service.
//
// `applyAction(player, action, ctx)` applies one semantic action to a character
// with server-supplied time. Partner replies that have come due are settled
// first, and a failed action leaves the character exactly as it was.

import { encounter, meetTable } from './encounters.js';
import { DOME_ACTIONS } from './dome-life.js';
import { redeemWrit } from './writs.js';
import { settleReplies, saveDraft, commitWriting, submitReview, buyCosmetic, equipCosmetic, requestJurisdiction } from './apprenticeship.js';
import { saveCanadaDraft, commitCanadaEmail } from './canada.js';
import { orderBarDrink } from './lounge.js';
import {
  setWish, dressPet, answerScenario, buyHint, buyTip, buyUpgrade, selectMusic, arrangePaintings, docReviewStart, docReviewCycle, docReviewStop,
  rest, drinkCoffee, drinkEspresso, eatSnack, settleZenGarden, openConflictedFile, eat, takeMoneybags, drinkWhiskey, sendHrEmail, studyTick, resetSeen,
  arcadeInsertCoin, arcadeStartRound, paperstackResult, adoptPet, nameButler,
  depositionStart, depositionStage,depositionAnswer, depositionAsk, depositionResolve, depositionQuit, setPracticePack, setZone, setAppearance, createCharacter, buyHaircut, buyOutfit,
} from './economy.js';

const HANDLERS = {
  ...DOME_ACTIONS,
  encounter,
  dispatch_parcel(p,a,ctx){
    if(p.runStatus==='ended'||a.stage!==p.shipment||p.shipment>=3)throw Error('Check the latest manifest.');
    const place=['depot','datacenter','depot'][p.shipment];
    if(p.zone!==place)throw Error('Go to '+(place==='depot'?'QuickShip':'Mara at the Data Center')+'.');
    encounter(p,{id:place==='depot'?'benson_defend':'mara_calder'},ctx);
    return {shipment:++p.shipment};
  },
  redeem_writ: redeemWrit,
  answer_scenario: (p, a, ctx) => answerScenario(p, a.scenarioId, a.choiceIndex, ctx),
  buy_hint: (p, a) => buyHint(p, a.scenarioId),
  buy_tip: (p, _a, ctx) => buyTip(p, ctx),
  buy_upgrade: (p, a, ctx) => buyUpgrade(p, a.id, ctx),
  select_music: selectMusic,
  arrange_paintings: (p, a, ctx) => arrangePaintings(p, a.slots, ctx),
  doc_review_start: (p, _a, ctx) => docReviewStart(p, ctx),
  doc_review_cycle: (p, _a, ctx) => docReviewCycle(p, ctx),
  doc_review_stop: (p) => docReviewStop(p),
  rest: (p, _a, ctx) => rest(p, ctx),
  coffee: (p, a, ctx) => drinkCoffee(p, a.butler === true, ctx),
  wishlist: (p, a) => setWish(p, a),
  dress_pet: (p, a) => dressPet(p, a.attire),
  espresso: (p, _a, ctx) => drinkEspresso(p, ctx),
  snack: (p, _a, ctx) => eatSnack(p, ctx),
  eat: (p, a) => eat(p, a.item),
  arcade_play: (p) => arcadeInsertCoin(p),
  arcade_round: (p, a, ctx) => arcadeStartRound(p, a.game, ctx),
  paperstack_result: (p, a, ctx) => paperstackResult(p, a, ctx),
  deposition_stage(p,a,ctx){
    const result=depositionStage(p,a,ctx);
    if(a.op!=='leave')meetTable(p,ctx);
    return result;
  },
  deposition_start: (p, a, ctx) => depositionStart(p, a, ctx),
  deposition_answer: (p, a, ctx) => depositionAnswer(p, a.choice, a.ms, ctx),
  deposition_ask: (p, a, ctx) => depositionAsk(p, a.option, a.ms, ctx),
  deposition_resolve: (p, a, ctx) => depositionResolve(p, a.how, a.ms, ctx),
  deposition_quit: (p) => depositionQuit(p),
  name_butler: (p, a) => nameButler(p, a.name),
  adopt_pet: (p, a) => adoptPet(p, a),
  take_moneybags: (p) => takeMoneybags(p),
  zen_garden: (p, _a, ctx) => settleZenGarden(p, ctx),
  open_conflicted_file: (p) => openConflictedFile(p),
  drink_whiskey: (p, _a, ctx) => drinkWhiskey(p, ctx),
  bar_drink: (p, a, ctx) => {
    const { drink, slowUntil } = orderBarDrink(p, a.id, ctx.now);
    return { id: drink.id, name: drink.name, cost: drink.cost, slows: drink.slows, slowUntil };
  },
  hr_email: (p, a) => sendHrEmail(p, a.category),
  study_tick: (p, a, ctx) => studyTick(p, a.ms, ctx),
  reset_seen: (p) => resetSeen(p),
  set_practice_pack: (p, a) => setPracticePack(p, a.id),
  set_zone: (p, a, ctx) => setZone(p, a.zone, {...ctx,enterMeeting:a.enterMeeting===true,guest:a.guest===true,mansion:a.mansion===true,villaRoom:a.villaRoom,teleport:a.teleport===true}),
  set_appearance: (p, a) => setAppearance(p, a.key, a.value),
  buy_outfit: (p, a) => buyOutfit(p, a.outfit),
  buy_haircut: (p, a) => buyHaircut(p, a.hairStyle, a.hair),
  apprenticeship_introduced: (p) => { p.apprenticeship.introduced = true; return { introduced: true }; },
  apprenticeship_save_draft: (p, a) => ({ saved: saveDraft(p, a.taskId, a.draft || {}) }),
  apprenticeship_review_draft: (p, a) => {
    p.apprenticeship.reviewDrafts[String(a.packId)] = {
      selected: Array.isArray(a.selected) ? a.selected.map(String).slice(0, 200) : [],
      notes: String(a.notes ?? '').slice(0, 6000),
    };
    return { saved: true };
  },
  apprenticeship_commit: (p, a, ctx) => commitWriting(p, a.taskId, ctx.now),
  apprenticeship_submit_review: (p, a, ctx) => submitReview(p, a.packId, Array.isArray(a.selected) ? a.selected : [], a.notes, ctx.now),
  apprenticeship_buy_cosmetic: (p, a) => buyCosmetic(p, a.id, a.wear!==false),
  apprenticeship_equip: (p, a) => equipCosmetic(p, a.id, !!a.worn),
  apprenticeship_request_jurisdiction: (p, a) => requestJurisdiction(p, a.label, a.topic, a.help),
  canada_draft: (p, a) => { saveCanadaDraft(p, a.id, a.text); return { saved: true }; },
  canada_commit_email: (p, a, ctx) => commitCanadaEmail(p, a.id, ctx.now),
  settle: () => ({}),
  create_character: (p, a, ctx) => createCharacter(p, a, ctx),
};

export const ACTION_TYPES = Object.keys(HANDLERS);

// Frequent or draft-only actions skip the settle pass and the rollback snapshot.
const LIGHT = new Set(['day_checkpoint', 'study_tick', 'settle', 'set_zone', 'apprenticeship_save_draft', 'apprenticeship_review_draft', 'canada_draft']);

export function isAction(type) { return Object.hasOwn(HANDLERS, type); }

export function applyAction(player, action, ctx) {
  const type = action?.type;
  const handler = HANDLERS[type];
  if (!handler) throw new Error(`Unknown action: ${type}`);
  if (!ctx || !Number.isFinite(ctx.now)) throw new Error('Action context requires a clock.');
  const context = { rng: Math.random, ...ctx };
  if(ctx.world?.guest&&['wear_suit','legacy_suit','apprenticeship_equip','dress_pet'].includes(type))
    throw Error('Use your own wardrobe.');
  if(type.startsWith('deposition_')&&type!=='deposition_start'){
    const s=player.deposition;
    if(action.run!==undefined&&(action.run!==s?.run||action.revision!==s?.revision))
      throw new Error('That decision has already been recorded.');
    if(s?.paused&&!['deposition_stage','deposition_quit'].includes(type))throw new Error('The reporter is off the record.');
  }
  const light = LIGHT.has(type);
  const delivered = type === 'create_character' || type === 'redeem_writ' || (light && type !== 'settle') ? [] : settleReplies(player, context.now);
  const snapshot = light ? null : JSON.stringify(player);
  const wasActive = player.runStatus !== 'ended';
  try {
    const result = handler(player, action, context) ?? {};
    const ended = wasActive && player.runStatus === 'ended';
    if (ended) player.endedAt = context.now;
    return { type, result, delivered, ended };
  } catch (error) {
    if (snapshot) {
      const restored = JSON.parse(snapshot);
      for (const key of Object.keys(player)) if (!(key in restored)) delete player[key];
      Object.assign(player, restored);
    }
    throw error;
  }
}
