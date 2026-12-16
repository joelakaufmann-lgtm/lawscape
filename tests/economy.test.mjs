import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { freshState, replaceState, state, normalizeSave, readLocalSeed, setPersistence, save, persistenceMode } from '../js/state.js';
import { applyAction, ACTION_TYPES, isAction } from '../js/actions.js';
import { ALL_MAIL_SCENARIOS, practiceInbox } from '../js/data/mail.js';
import { WRITING_TASKS } from '../js/data/apprenticeship.js';
import { PARTNER_DELAY_MS } from '../js/apprenticeship.js';
import { DOC_REVIEW_CYCLE_MS, DOC_REVIEW_REWARD, MONEYBAGS_SAFE_GOLD, RILEY_HINT_COST, LINDA_TIP_COST, DRUNK_PENALTY_ZONES, PAPERSTACK_DAILY_CAP, PAPERSTACK_GOLD_PER_LINE, dayKey } from '../js/data/work.js';
import { encodeStackLog, replayPaperStack } from '../js/paperstack.js';
import { DEPOSITIONS } from '../js/data/deposition.js';
import { botLog } from './helpers/paperstack-bot.mjs';
import { PAL } from '../js/engine/palette.js';
import { STUDY_TICK_MAX_MS } from '../js/economy.js';

const ctx = (now, rng = () => 0) => ({ now, rng });
const run = (p, action, now = 1000, rng) => applyAction(p, action, ctx(now, rng));
function office(gold = 0) { const p = freshState(); p.gold = gold; p.zone = 'office'; return p; }

test('haircuts require the shop and charge once for a confirmed style and color together', () => {
  const p = office(99);
  const cut = { type: 'buy_haircut', hairStyle: 15, hair: 17 };
  assert.throws(() => run(p, cut), /Visit the barber/);
  run(p, { type: 'set_zone', zone: 'barbershop' });
  const before = structuredClone(p);
  assert.throws(() => run(p, cut), /1 more gold/);
  for (const invalid of [{ hairStyle: -1 }, { hair: '17' }, { hairStyle: 16 }, { hair: 18 }]) {
    assert.throws(() => run(p, { ...cut, ...invalid }), /catalog/);
  }
  for (const key of ['hair', 'hairStyle']) {
    assert.throws(() => run(p, { type: 'set_appearance', key, value: 4 }), /barber shop/);
  }
  assert.deepEqual(p, before);
  p.gold = 100;
  assert.equal(run(p, cut).result.cost, 100);
  assert.deepEqual([p.hairStyle, p.hair, p.gold], [15, 17, 0]);
  assert.equal(run(p, cut).result.cost, 0);
  assert.equal(run(p, { type: 'set_appearance', key: 'facialHair', value: 2 }).result.value, 2);
});
function scenario(p, grade) {
  const pool = practiceInbox(p, ALL_MAIL_SCENARIOS).unread.filter((s) => !s.isTestPack);
  for (const s of pool) { const i = s.choices.findIndex((c) => c.grade === grade); if (i >= 0) return { s, i }; }
  throw new Error(`no ${grade} choice`);
}

test('the action catalogue is closed and every type is dispatchable', () => {
  assert.ok(ACTION_TYPES.length >= 30);
  assert.equal(isAction('answer_scenario'), true); assert.equal(isAction('mint_gold'), false);
  assert.throws(() => run(freshState(), { type: 'mint_gold' }), /Unknown action/);
  assert.throws(() => applyAction(freshState(), { type: 'settle' }, {}), /clock/);
});

test('correct answers pay gold, build a streak and heal at two; wrong answers damage with Riley halving', () => {
  const p = office();
  const first = scenario(p, 'correct');
  const out = run(p, { type: 'answer_scenario', scenarioId: first.s.id, choiceIndex: first.i });
  assert.equal(out.result.correct, true); assert.equal(out.result.earned, first.s.gold+40); assert.equal(p.gold, first.s.gold+40);
  assert.equal(p.streak, 1); assert.equal(out.result.healed, 0); assert.ok(p.seen.includes(first.s.id));
  p.ethics = 50;
  const second = scenario(p, 'correct');
  const two = run(p, { type: 'answer_scenario', scenarioId: second.s.id, choiceIndex: second.i });
  assert.equal(two.result.healed, 10); assert.equal(p.ethics, 60); assert.equal(p.streak, 2);
  assert.throws(() => run(p, { type: 'answer_scenario', scenarioId: second.s.id, choiceIndex: second.i }), /not open/);
  const wrong = scenario(p, 'wrong');
  const three = run(p, { type: 'answer_scenario', scenarioId: wrong.s.id, choiceIndex: wrong.i });
  assert.equal(three.result.dmg, 30); assert.equal(p.ethics, 30); assert.equal(p.streak, 0); assert.equal(p.wrongStreak, 1);
  p.upgrades.push('paralegal');
  const again = scenario(p, 'wrong');
  const four = run(p, { type: 'answer_scenario', scenarioId: again.s.id, choiceIndex: again.i });
  assert.equal(four.result.dmg, 23); assert.equal(four.result.rileyHalved, true); assert.equal(p.ethics, 7);
  assert.throws(() => run(p, { type: 'answer_scenario', scenarioId: again.s.id, choiceIndex: 99 }), /not open|Choose/);
});

test('three wrong answers in a row disbar a fresh attorney and the envelope reports the ended run', () => {
  const p = office();
  let ended = false;
  for (let i = 0; i < 3; i++) {
    const { s, i: idx } = scenario(p, 'wrong');
    ended = run(p, { type: 'answer_scenario', scenarioId: s.id, choiceIndex: idx }, 5000 + i).ended;
  }
  assert.equal(ended, true); assert.equal(p.runStatus, 'ended'); assert.equal(p.ethics, 0); assert.equal(p.endedAt, 5002);
  assert.throws(() => run(p, { type: 'rest' }), /ended/);
});

test('Canada questions apply the full economy, count toward their pack and accept the old pack id', () => {
  const p = office(); p.practicePack = 'canada';
  const { s, i } = scenario(p, 'correct');
  assert.equal(s.sourceType, 'canada-style'); assert.ok(s.gold >= 35);
  const out = run(p, { type: 'answer_scenario', scenarioId: s.id, choiceIndex: i });
  assert.equal(out.result.earned, s.gold+40); assert.equal(p.gold, s.gold+40); assert.equal(p.packCorrect.canada, 1); assert.equal(p.streak, 1);
  const wrong = scenario(p, 'wrong');
  run(p, { type: 'answer_scenario', scenarioId: wrong.s.id, choiceIndex: wrong.i });
  assert.equal(p.ethics, 70); assert.equal(p.streak, 0);
  assert.equal(run(p, { type: 'set_practice_pack', id: 'canada-test' }).result.id, 'canada');
  assert.equal(freshState().practicePack, 'mixed', 'new attorneys start with mixed questions');
});

test('consecutive correct answers multiply gold up to x1.5 and a wrong answer resets the bonus', () => {
  const p = office(); p.practicePack = 'mixed'; p.casesDone = 12;
  for (const expected of [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.5]) {
    const { s, i } = scenario(p, 'correct');
    const out = run(p, { type: 'answer_scenario', scenarioId: s.id, choiceIndex: i });
    assert.equal(out.result.multiplier, expected); assert.equal(out.result.earned, Math.round(s.gold * expected)+([40,30,20][p.correctDone-1]||0));
  }
  p.upgrades.push('monitor');
  const boosted = scenario(p, 'correct');
  assert.equal(run(p, { type: 'answer_scenario', scenarioId: boosted.s.id, choiceIndex: boosted.i }).result.earned, Math.round(boosted.s.gold * 1.15 * 1.5));
  const wrong = scenario(p, 'wrong');
  run(p, { type: 'answer_scenario', scenarioId: wrong.s.id, choiceIndex: wrong.i });
  const reset = scenario(p, 'correct');
  assert.equal(run(p, { type: 'answer_scenario', scenarioId: reset.s.id, choiceIndex: reset.i }).result.multiplier, 1);
});

test('five correct SQE answers grant the powdered wig once, owned but not worn', () => {
  const p = office(); p.practicePack = 'sqe'; p.casesDone = 12;
  const granted = [];
  for (let n = 0; n < 6; n++) {
    const { s, i } = scenario(p, 'correct');
    granted.push(run(p, { type: 'answer_scenario', scenarioId: s.id, choiceIndex: i }).result.unlocked);
  }
  assert.deepEqual(granted, [[], [], [], [], ['wig-powdered'], []]);
  assert.equal(p.packCorrect.sqe, 6);
  assert.ok(p.apprenticeship.cosmetics.includes('wig-powdered')); assert.ok(!p.apprenticeship.equipped.includes('wig-powdered'));
  p.zone='apartment';
  assert.equal(run(p, { type: 'apprenticeship_equip', id: 'wig-powdered', worn: true }).result.worn, true);
  assert.deepEqual(p.apprenticeship.equipped, ['wig-powdered']);
});

test('arriving at the firm or court impaired costs 10 Ethics once per drink; home, the street and the lounge are safe', () => {
  const p = freshState(); p.zone = 'sidebar'; p.gold = 20;
  run(p, { type: 'bar_drink', id: 'ale' }, 1000);
  assert.equal(run(p, { type: 'set_zone', zone: 'street' }, 1500).result.ethicsLost, 0);
  assert.equal(run(p, { type: 'set_zone', zone: 'apartment' }, 2000).result.ethicsLost, 0);
  const office = run(p, { type: 'set_zone', zone: 'office' }, 3000);
  assert.deepEqual(office.result, { zone: 'office', ethicsLost: 10, disbarred: false }); assert.equal(p.ethics, 90);
  assert.equal(run(p, { type: 'set_zone', zone: 'corner_office' }, 4000).result.ethicsLost, 0, 'one charge per drink');
  p.zone = 'sidebar'; run(p, { type: 'bar_drink', id: 'ale' }, 5000);
  assert.equal(run(p, { type: 'set_zone', zone: 'office' }, 6000).result.ethicsLost, 10); assert.equal(p.ethics, 80);
  assert.equal(run(p, { type: 'set_zone', zone: 'courtroom' }, 50_000).result.ethicsLost, 0, 'sober again');
  p.ethics = 10; p.zone = 'sidebar'; run(p, { type: 'bar_drink', id: 'ale' }, 60_000);
  const out = run(p, { type: 'set_zone', zone: 'courtroom' }, 61_000);
  assert.equal(out.result.disbarred, true); assert.equal(out.ended, true); assert.equal(p.runStatus, 'ended');
  assert.ok(DRUNK_PENALTY_ZONES.includes('great_hall'), 'arriving drunk at the Supreme Court’s Great Hall costs Ethics too');
});

test('the office espresso machine heals on a cooldown and sobers an impaired attorney', () => {
  const p = office();
  assert.throws(() => run(p, { type: 'espresso' }, 1000), /espresso machine/);
  p.upgrades.push('espresso'); p.ethics = 50;
  p.zone = 'sidebar'; assert.throws(() => run(p, { type: 'espresso' }, 1000), /main office/); p.zone = 'office';
  assert.deepEqual(run(p, { type: 'espresso' }, 1000).result, { healed: 5, sobered: false }); assert.equal(p.ethics, 55);
  assert.throws(() => run(p, { type: 'espresso' }, 31_000), /heating up/);
  assert.equal(run(p, { type: 'espresso' }, 91_000).result.healed, 5);
  p.ethics = 100; assert.throws(() => run(p, { type: 'espresso' }, 200_000), /already full/);
  p.slowUntil = 250_000;
  const out = run(p, { type: 'espresso' }, 200_000);
  assert.equal(out.result.sobered, true); assert.equal(p.slowUntil, 200_000); assert.equal(p.ethics, 100);
});

test('Briefcase Dash costs 5 gold for three rounds and credits are consumed per run', () => {
  const p = freshState(); p.zone = 'office'; p.gold = 10;
  assert.throws(() => run(p, { type: 'arcade_play' }), /Shannon’s/);
  p.zone = 'sidebar'; p.gold = 3; assert.throws(() => run(p, { type: 'arcade_play' }), /need 5 gold/);
  p.gold = 10; assert.deepEqual(run(p, { type: 'arcade_play' }).result, { cost: 5, credits: 3 }); assert.equal(p.gold, 5);
  assert.throws(() => run(p, { type: 'arcade_play' }), /still have credits/);
  for (const left of [2, 1, 0]) assert.deepEqual(run(p, { type: 'arcade_round' }).result, { credits: left, game: 'dash', seed: 0 });
  assert.throws(() => run(p, { type: 'arcade_round' }), /Insert 5 gold/);
  assert.equal(p.gold, 5); assert.equal(p.arcadeRound, null);
});

test('Paper Stack rounds carry a server seed and a verified game pays per line up to the daily cap', () => {
  const p = freshState(); p.zone = 'sidebar'; p.gold = 10;
  const T = Date.UTC(2026, 11, 9, 12);
  run(p, { type: 'arcade_play' }, T);
  assert.throws(() => run(p, { type: 'arcade_round', game: 'pinball' }, T), /Unknown arcade game/);
  const round = run(p, { type: 'arcade_round', game: 'stack' }, T, () => 0.5).result;
  assert.equal(round.game, 'stack'); assert.ok(Number.isInteger(round.seed) && round.seed > 0);
  assert.deepEqual(p.arcadeRound, { game: 'stack', seed: round.seed, at: T });
  assert.throws(() => run(p, { type: 'paperstack_result', seed: round.seed + 1, log: '' }, T), /does not match/);
  assert.throws(() => run(p, { type: 'paperstack_result', seed: round.seed, log: 'nonsense!' }, T), /could not be verified/);
  assert.deepEqual(p.arcadeRound, { game: 'stack', seed: round.seed, at: T }, 'a failed report keeps the round');
  const log = encodeStackLog(botLog(round.seed));
  const expected = replayPaperStack(round.seed, log);
  assert.ok(expected.lines >= 1);
  const out = run(p, { type: 'paperstack_result', seed: round.seed, log }, T + 60_000).result;
  assert.equal(out.lines, expected.lines); assert.equal(out.score, expected.score);
  assert.equal(out.earned, expected.lines * PAPERSTACK_GOLD_PER_LINE);
  assert.equal(out.paid, Math.min(out.earned, PAPERSTACK_DAILY_CAP));
  assert.equal(p.gold, 5 + out.paid); assert.equal(p.arcadeRound, null); assert.equal(p.arcadePayDay, dayKey(T));
  assert.equal(p.paperstackBest.score, expected.score); assert.equal(out.isNewBest, true);
  assert.throws(() => run(p, { type: 'paperstack_result', seed: round.seed, log }, T), /Start a round first/);
  // The daily cap: one gold left today, then a fresh ledger tomorrow.
  p.arcadePaidToday = PAPERSTACK_DAILY_CAP - 1;
  run(p, { type: 'arcade_round', game: 'stack' }, T, () => 0.5);
  const capped = run(p, { type: 'paperstack_result', seed: round.seed, log }, T).result;
  assert.equal(capped.paid, 1); assert.equal(capped.capped, true); assert.equal(capped.remainingToday, 0); assert.equal(capped.isNewBest, false);
  run(p, { type: 'arcade_round', game: 'stack' }, T + 86_400_000, () => 0.5);
  const fresh = run(p, { type: 'paperstack_result', seed: round.seed, log }, T + 86_400_000).result;
  assert.equal(fresh.paid, Math.min(fresh.earned, PAPERSTACK_DAILY_CAP)); assert.equal(p.arcadePayDay, dayKey(T + 86_400_000));
  assert.throws(() => run(p, { type: 'arcade_round', game: 'stack' }, T), /Insert 5 gold/);
  const saved = normalizeSave({ arcadeRound: { game: 'nope', seed: 1 }, arcadePaidToday: -3, paperstackBest: { score: 'x' }, arcadePayDay: 5 });
  assert.equal(saved.arcadeRound, null); assert.equal(saved.arcadePaidToday, 0); assert.equal(saved.paperstackBest, null); assert.equal(saved.arcadePayDay, '');
  assert.deepEqual(normalizeSave({ arcadeRound: { game: 'stack', seed: 9, at: 'x' } }).arcadeRound, { game: 'stack', seed: 9, at: 0 });
});

const DAY = Date.UTC(2026, 11, 9, 15);
const turns = DEPOSITIONS.demo.defend.turns, topics = DEPOSITIONS.demo.take.topics;
function depoPlayer(zone = 'conference_room') { const p = freshState(); p.zone = zone; p.gold = 20; return p; }

test('a deposition starts at the conference table, risks Ethics on the first run of a side per UTC day, and is practice after that', () => {
  const p = depoPlayer('office');
  assert.throws(() => run(p, { type: 'deposition_start', mode: 'defend' }, DAY), /conference table/);
  p.zone = 'conference_room';
  assert.throws(() => run(p, { type: 'deposition_start', mode: 'argue' }, DAY), /Unknown deposition mode/);
  assert.throws(() => run(p, { type: 'deposition_start', file: 'nope' }, DAY), /Unknown deposition file/);
  assert.throws(() => run(p, { type: 'deposition_start', mode: 'defend', jurisdiction: 'texas' }, DAY), /Unknown deposition rules/);
  const first = run(p, { type: 'deposition_start', mode: 'defend' }, DAY).result;
  assert.deepEqual(first, { id: 'demo', mode: 'defend', jurisdiction: 'federal', paid: true, abandoned: false });
  assert.equal(p.deposition.turn, 0); assert.equal(p.deposition.paid, true); assert.equal(p.deposition.transcript[0].who,'note');
  assert.deepEqual(p.depositionPaid, { 'demo:defend': dayKey(DAY) });
  const again = run(p, { type: 'deposition_start', mode: 'defend', jurisdiction: 'california' }, DAY + 60_000).result;
  assert.deepEqual(again, { id: 'demo', mode: 'defend', jurisdiction: 'california', paid: false, abandoned: true }, 'the other rule set is the same side of the file for the day');
  assert.equal(p.deposition.jurisdiction, 'california');
  assert.equal(run(p, { type: 'deposition_start', mode: 'take' }, DAY).result.paid, true, 'the other side still pays');
  const tomorrow = run(p, { type: 'deposition_start', mode: 'defend' }, DAY + 86_400_000).result;
  assert.equal(tomorrow.paid, true);
  assert.deepEqual(Object.keys(p.depositionPaid), ['demo:defend'], 'yesterday’s ledger is pruned');
  // One paid run per side per day, whichever file: another file's defend is practice, its take still pays.
  const q = depoPlayer();
  assert.equal(run(q, { type: 'deposition_start', mode: 'defend', file: 'goodman' }, DAY).result.paid, true);
  assert.equal(run(q, { type: 'deposition_start', mode: 'defend', file: 'benson' }, DAY).result.paid, false);
  assert.equal(run(q, { type: 'deposition_start', mode: 'take', file: 'cross' }, DAY).result.paid, true);
  assert.equal(run(q, { type: 'deposition_start', mode: 'take' }, DAY).result.paid, false);
  assert.deepEqual(Object.keys(q.depositionPaid).sort(), ['benson:defend', 'cross:take', 'demo:take', 'goodman:defend']);
});

test('defending: correct calls pay 100 gold, baseless ones cost 1 Ethics, missed calls pay nothing, and the last turn carries the summary', () => {
  const p = depoPlayer();
  run(p, { type: 'deposition_start', mode: 'defend' }, DAY);
  assert.throws(() => run(p, { type: 'deposition_ask', option: 0 }, DAY), /No question to ask/);
  let gold = 20, ethics = 100;
  turns.forEach((turn, i) => {
    const choice = i % 3 === 0 ? 'none' : i % 3 === 1 ? (turn.flaw || 'form') : 'speculation';
    const out = run(p, { type: 'deposition_answer', choice }, DAY).result;
    if (['correct','clean'].includes(out.result)) { gold += 100; assert.equal(out.earned, 100); assert.equal(out.dmg, 0); }
    else if (out.result === 'wrong') { ethics -= 1; assert.equal(out.dmg, 1); assert.equal(out.earned, 0); }
    else { assert.equal(out.earned, 0); assert.equal(out.dmg, 0); }
    assert.equal(p.gold, gold); assert.equal(p.ethics, ethics);
    assert.ok(out.entries.length >= 2 && out.why && out.paid === true && out.turn === i + 1);
    assert.equal(out.done, i === turns.length - 1);
    assert.equal(!!out.summary, i === turns.length - 1);
  });
  assert.ok(gold > 20 && ethics < 100, 'the walk exercised both outcomes');
  assert.equal(p.deposition.done, true);
  assert.throws(() => run(p, { type: 'deposition_answer', choice: 'none' }, DAY), /No deposition is in progress/);
  assert.deepEqual(run(p, { type: 'deposition_quit' }, DAY).result, { cleared: true });
  assert.equal(p.deposition, null);
});

test('taking: a clean question pays, a drawn objection costs Ethics when asked, and resolving it is neutral', () => {
  const p = depoPlayer();
  run(p, { type: 'deposition_start', mode: 'take' }, DAY);
  const flawed = topics[0].options.findIndex((option) => option.flaw && option.flaw !== 'privilege');
  const clean = topics[0].options.findIndex((option) => !option.flaw);
  assert.throws(() => run(p, { type: 'deposition_ask', option: '0' }, DAY), /not available/);
  assert.throws(() => run(p, { type: 'deposition_resolve', how: 'withdraw' }, DAY), /No objection/);
  const drawn = run(p, { type: 'deposition_ask', option: flawed }, DAY).result;
  assert.equal(drawn.objection, topics[0].options[flawed].flaw); assert.equal(drawn.dmg, 1); assert.equal(p.ethics, 99); assert.ok(drawn.pending);
  assert.throws(() => run(p, { type: 'deposition_ask', option: clean }, DAY), /objection first/);
  const withdrawn = run(p, { type: 'deposition_resolve', how: 'withdraw' }, DAY).result;
  assert.equal(withdrawn.earned, 0); assert.equal(withdrawn.dmg, 0); assert.equal(p.ethics, 99); assert.equal(withdrawn.pending, null);
  const asked = run(p, { type: 'deposition_ask', option: clean }, DAY).result;
  assert.equal(asked.earned, 100); assert.equal(p.gold, 120); assert.equal(asked.turn, 1);
  assert.throws(() => run(p, { type: 'deposition_resolve', how: 'shout' }, DAY), /No objection/);
});

test('a practice run pays for correct decisions without losing Ethics; leaving the room pauses the deposition', () => {
  const paid = depoPlayer(), practice = depoPlayer();
  run(paid, { type: 'deposition_start', mode: 'defend' }, DAY);
  run(practice, { type: 'deposition_start', mode: 'defend' }, DAY);
  run(practice, { type: 'deposition_start', mode: 'defend' }, DAY + 1);
  const walk = turns.map((turn) => turn.flaw || 'form');
  for (const choice of walk) {
    const a = run(paid, { type: 'deposition_answer', choice }, DAY).result, b = run(practice, { type: 'deposition_answer', choice }, DAY).result;
    assert.deepEqual(a.tally, b.tally); assert.equal(b.earned, a.earned); assert.equal(b.dmg, 0); assert.equal(b.paid, false);
  }
  assert.equal(practice.gold, paid.gold); assert.equal(practice.ethics, 100);
  assert.ok(paid.gold > 20 && paid.ethics < 100);
  const p = depoPlayer();
  run(p, { type: 'deposition_start', mode: 'defend' }, DAY);
  p.zone = 'office';
  const before = JSON.stringify(p.deposition);
  assert.throws(() => run(p, { type: 'deposition_answer', choice: 'none' }, DAY), /Return to the conference table/);
  assert.equal(JSON.stringify(p.deposition), before);
  p.zone = 'conference_room';
  assert.throws(() => run(p, { type: 'deposition_answer', choice: 'hearsay' }, DAY), /Unknown objection/);
  assert.equal(p.deposition.turn, 0);
});

test('a baseless objection on the last point of Ethics ends the run and clears the table', () => {
  const p = depoPlayer(); p.ethics = 1;
  run(p, { type: 'deposition_start', mode: 'defend' }, DAY);
  const out = run(p, { type: 'deposition_answer', choice: 'speculation' }, DAY);
  assert.equal(out.result.result, 'wrong'); assert.equal(out.result.disbarred, true); assert.equal(out.ended, true);
  assert.equal(p.runStatus, 'ended'); assert.equal(p.deposition, null);
  assert.throws(() => run(p, { type: 'deposition_answer', choice: 'none' }, DAY));
  assert.deepEqual(run(p, { type: 'deposition_quit' }, DAY).result, { cleared: false });
  const saved = normalizeSave({ deposition: { id: 'demo', mode: 'take', turn: 2, used: [1, 'x'], pending: { optionIndex: 0, flaw: 'form' }, tally: { clean: 2 }, transcript: [{ who: 'you', text: 'x' }], paid: 1 }, depositionPaid: { 'demo:defend': '2026-12-09', bogus: 'no', 'demo:take': 7 } });
  assert.deepEqual(saved.deposition, { id: 'demo', mode: 'take', jurisdiction: 'federal', turn: 2, used: [1], pending: { optionIndex: 0, flaw: 'form' }, done: false, tally: { clean: 2, drawn: 0, withdrawn: 0, pressed: 0, refused: 0 }, exhibits: [],introduced:[],deadline:0,remaining:20000,paused:false,run:'legacy-0',revision:0,totals:{gold:0,ethics:0},transcript:[{who:'you',text:'x'}], paid: true, startedAt: 0 });
  assert.deepEqual(normalizeSave({ deposition: { id: 'demo', mode: 'take', turn: 0, exhibits: ['ex4', 'bogus', 3] } }).deposition.exhibits, ['ex4']);
  assert.deepEqual(saved.depositionPaid, { 'demo:defend': '2026-12-09' });
  assert.equal(normalizeSave({ deposition: { id: 'nope', mode: 'defend', turn: 0 } }).deposition, null);
  assert.equal(normalizeSave({ deposition: { id: 'demo', mode: 'defend', turn: 0, jurisdiction: 'california' } }).deposition.jurisdiction, 'california');
  assert.equal(normalizeSave({ deposition: { id: 'demo', mode: 'defend', turn: 0, jurisdiction: 'mars' } }).deposition.jurisdiction, 'federal');
});

test('pet adoption happens once, from the Shipping Depot, with a sanitised name', () => {
  const p = freshState(); p.zone = 'office'; p.gold = 5000;
  assert.throws(() => run(p, { type: 'adopt_pet', kind: 'dog', name: 'Rex' }), /apartment/);
  p.zone = 'depot';
  assert.throws(() => run(p, { type: 'adopt_pet', kind: 'dragon', name: 'Rex' }), /cat or a dog/);
  p.gold = 100; assert.throws(() => run(p, { type: 'adopt_pet', kind: 'dog', name: 'Rex' }), /2000 gold/);
  p.gold = 5000;
  const out = run(p, { type: 'adopt_pet', kind: 'dog', name: `  ${'A'.repeat(30)}  ` });
  assert.equal(out.result.name, 'A'.repeat(24)); assert.equal(out.result.cost, 2000); assert.equal(p.gold, 3000); assert.equal(p.pet.kind, 'dog');
  assert.throws(() => run(p, { type: 'adopt_pet', kind: 'cat', name: 'Two' }), /already/);
  const q = freshState(); q.zone = 'depot'; q.gold = 2000;
  assert.equal(run(q, { type: 'adopt_pet', kind: 'cat', name: '   ' }).result.name, 'Counsel');
  assert.equal(normalizeSave({ pet: { kind: 'dragon', name: 'x' } }).pet, null);
  assert.deepEqual(normalizeSave({ pet: { kind: 'cat', name: '  Tabby  Cat ', adoptedAt: 'x' } }).pet, { kind: 'cat', name: 'Tabby Cat', adoptedAt: 0 });
});

test('upgrades deduct gold, add Ethics capacity and refuse duplicates, and a failed purchase leaves state untouched', () => {
  const p = office(100); p.ethics = 100;
  const snapshot = JSON.stringify(p);
  assert.throws(() => run(p, { type: 'buy_upgrade', id: 'paralegal' }), /need 2000 gold/);
  assert.equal(JSON.stringify(p), snapshot);
  assert.throws(() => run(p,{type:'buy_upgrade',id:'mattress'}),/Shipping Depot/);
  p.zone='depot';
  run(p, { type: 'buy_upgrade', id: 'mattress' });
  assert.equal(p.gold, 20); assert.equal(p.ethics, 120); assert.deepEqual(p.upgrades, ['mattress']);
  assert.throws(() => run(p, { type: 'buy_upgrade', id: 'mattress' }), /already own/);
  assert.throws(() => run(p, { type: 'buy_upgrade', id: 'nope' }), /Unknown upgrade/);
});

test('the Moneybags theft caps Ethics at 50 and the third purchase afterwards triggers the audit', () => {
  const p = office(0); p.zone = 'corner_office';
  const out = run(p, { type: 'take_moneybags' });
  assert.equal(out.result.disbarred, false); assert.equal(p.gold, MONEYBAGS_SAFE_GOLD); assert.equal(p.ethics, 1);
  assert.throws(() => run(p, { type: 'take_moneybags' }), /empty/);
  p.zone='depot';
  const results = ['monitor', 'mattress', 'coffee'].map((id) => run(p, { type: 'buy_upgrade', id }));
  assert.deepEqual(results.map((r) => r.result.escaped), [1, 2, 2]);
  assert.equal(results[2].result.audit, true); assert.equal(results[2].ended, true); assert.equal(p.ethics, 0);
});

test('rest, coffee and meals respect cooldowns, upgrades, zones and full Ethics', () => {
  const p = freshState(); p.zone = 'apartment'; p.gold = 20; p.ethics = 40;
  assert.throws(() => run({ ...p, zone: 'office' }, { type: 'rest' }), /apartment/);
  assert.equal(run(p, { type: 'rest' }, 250_000).result.healed, 15);
  assert.throws(() => run(p, { type: 'rest' }, 250_000 + 60_000), /Rest again in 180s/);
  assert.equal(run(p, { type: 'rest' }, 250_000 + 240_000).result.healed, 15);
  assert.throws(() => run(p, { type: 'coffee' }), /Coffee Machine/);
  p.upgrades.push('coffee');
  assert.equal(run(p, { type: 'coffee' }).result.healed, 2);
  assert.equal(run(p, { type: 'eat', item: 'ramen' }).result.healed, 5); assert.equal(p.gold, 15);
  assert.throws(() => run(p, { type: 'eat', item: 'meal' }), /Kitchen/);
  p.upgrades.push('kitchen');
  assert.throws(() => run(p, { type: 'eat', item: 'ramen' }), /Cook a meal/);
  assert.equal(run(p, { type: 'eat', item: 'meal' }).result.healed, 30);
  p.gold = 200; p.ethics = 200; p.zone='depot'; run(p, { type: 'buy_upgrade', id: 'mattress' }); p.zone='apartment';
  p.ethics = 130;
  assert.throws(() => run(p, { type: 'eat', item: 'meal' }), /already full/);
  assert.throws(() => run(p, { type: 'coffee' }), /already full/);
  assert.throws(() => run(p, { type: 'rest' }, 10_000_000), /spotless/);
});

test('document review pays once per elapsed minute from the server clock and keeps its cadence', () => {
  const p = office();
  assert.throws(() => run(p, { type: 'doc_review_cycle' }), /not active/);
  assert.throws(() => run({ ...p, zone: 'sidebar' }, { type: 'doc_review_start' }), /main office/);
  run(p, { type: 'doc_review_start' }, 10_000);
  assert.equal(run(p, { type: 'doc_review_start' }, 20_000).result.resumed, true);
  assert.equal(run(p, { type: 'doc_review_cycle' }, 10_000 + DOC_REVIEW_CYCLE_MS - 1).result.cycles, 0);
  const paid = run(p, { type: 'doc_review_cycle' }, 10_000 + DOC_REVIEW_CYCLE_MS + 500);
  assert.equal(paid.result.cycles, 1); assert.equal(p.gold, DOC_REVIEW_REWARD); assert.equal(p.lastDocReviewAt, 10_000 + DOC_REVIEW_CYCLE_MS);
  const late = run(p, { type: 'doc_review_cycle' }, 10_000 + 3 * DOC_REVIEW_CYCLE_MS + 10);
  assert.equal(late.result.cycles, 2); assert.equal(p.documentsReviewed, 3); assert.equal(p.gold, 3 * DOC_REVIEW_REWARD);
  assert.equal(run(p, { type: 'doc_review_stop' }).result.wasActive, true); assert.equal(p.docReviewStartedAt, 0);
});

test('study ticks are clamped to elapsed time and a hard cap, and stop after the run ends', () => {
  const p = office();
  assert.equal(run(p, { type: 'study_tick', ms: 50 }, 1000).result.credited, 50);
  assert.equal(run(p, { type: 'study_tick', ms: 50 }, 1040).result.credited, 50);
  assert.equal(run(p, { type: 'study_tick', ms: 60_000 }, 2040).result.credited, 1350);
  assert.equal(run(p, { type: 'study_tick', ms: 60_000 }, 102_040).result.credited, STUDY_TICK_MAX_MS);
  assert.equal(p.billableStudyMs, 50 + 50 + 1350 + STUDY_TICK_MAX_MS);
  assert.throws(() => run(p, { type: 'study_tick', ms: -1 }, 200_000), /Invalid/);
  p.runStatus = 'ended';
  assert.equal(run(p, { type: 'study_tick', ms: 50 }, 300_000).result.credited, 0);
});

test('hints and tips are paid once with the right prerequisites', () => {
  const p = office(500);
  const { s } = scenario(p, 'correct');
  assert.throws(() => run(p, { type: 'buy_hint', scenarioId: s.id }), /Riley needs/);
  p.upgrades.push('paralegal', 'subscription');
  assert.equal(run(p, { type: 'buy_hint', scenarioId: s.id }).result.rule, s.rule);
  assert.equal(p.gold, 500 - RILEY_HINT_COST); assert.equal(p.hintScenarioId, s.id);
  assert.throws(() => run(p, { type: 'buy_hint', scenarioId: s.id }), /already researched/);
  const tip = run(p, { type: 'buy_tip' }, 1, () => 0.99);
  assert.equal(tip.result.tipIndex, 7); assert.equal(p.gold, 500 - RILEY_HINT_COST - LINDA_TIP_COST); assert.equal(p.tipsPurchased, 1);
  p.gold = 0;
  assert.throws(() => run(p, { type: 'buy_tip' }), /Come back with/);
});

test('whiskey is a single impairing drink in Jim’s office and bar drinks only slow', () => {
  const p = freshState(); p.zone = 'corner_office'; p.gold = 10;
  const out = run(p, { type: 'drink_whiskey' }, 1000);
  assert.equal(p.ethics, 98); assert.equal(out.result.slowUntil, 41_000); assert.equal(p.slowUntil, 41_000);
  assert.throws(() => run(p, { type: 'drink_whiskey' }, 2000), /warning sign/);
  p.zone = 'sidebar';
  const ale = run(p, { type: 'bar_drink', id: 'ale' }, 50_000);
  assert.equal(ale.result.slows, true); assert.equal(p.slowUntil, 90_000); assert.equal(p.ethics, 98); assert.equal(p.gold, 7);
});

test('every non-trivial action settles due partner replies first and reports them', () => {
  const p = office(); p.apprenticeship.drafts[WRITING_TASKS[0].id] = { text: 'A reply.', issue: WRITING_TASKS[0].issue, action: WRITING_TASKS[0].action, evidence: WRITING_TASKS[0].evidence };
  run(p, { type: 'apprenticeship_commit', taskId: WRITING_TASKS[0].id }, 1000);
  assert.throws(() => run(p, { type: 'buy_upgrade', id: 'monitor' }, 1000), /partner/);
  assert.equal(run(p, { type: 'settle' }, 1000 + PARTNER_DELAY_MS - 1).delivered.length, 0);
  const out = run(p, { type: 'hr_email', category: 'bug' }, 1000 + PARTNER_DELAY_MS);
  assert.equal(out.delivered.length, 1); assert.equal(p.gold, 40); assert.equal(out.result.ticket, '0001');
  assert.equal(run(p, { type: 'settle' }, 99_999).delivered.length, 0);
});

test('wrong answers join the study list with the chosen reply, and a later correct answer clears them', () => {
  const p = office();
  const wrong = scenario(p, 'wrong');
  const out = run(p, { type: 'answer_scenario', scenarioId: wrong.s.id, choiceIndex: wrong.i }, 4000);
  assert.deepEqual(p.missed, [{ id: wrong.s.id, choiceIndex: wrong.i, at: 4000 }]); assert.equal(out.result.missedCount, 1);
  const right = scenario(p, 'correct');
  const paid = run(p, { type: 'answer_scenario', scenarioId: right.s.id, choiceIndex: right.i }, 5000);
  assert.equal(paid.result.base, right.s.gold); assert.equal(paid.result.goldMult, 1); assert.equal(paid.result.missedCount, 1);
  run(p, { type: 'reset_seen' });
  const retry = run(p, { type: 'answer_scenario', scenarioId: wrong.s.id, choiceIndex: wrong.s.choices.findIndex((c) => c.grade === 'correct') }, 6000);
  assert.deepEqual(p.missed, []); assert.equal(retry.result.missedCount, 0);
  assert.deepEqual(normalizeSave({ missed: [{ id: 'x', choiceIndex: 1 }, { id: 2 }, 'junk', { id: 'y', choiceIndex: 0, at: 'z' }] }).missed, [{ id: 'x', choiceIndex: 1, at: 0 }, { id: 'y', choiceIndex: 0, at: 0 }]);
  assert.deepEqual(normalizeSave({ upgrades: ['artwork', 'office_window'] }).upgrades, ['snack_fridge', 'work_phone']);
});

test('the office snack fridge heals 8 on a two-minute cooldown', () => {
  const p = office(); p.ethics = 50;
  assert.throws(() => run(p, { type: 'snack' }, 1000), /snack fridge yet/);
  p.upgrades.push('snack_fridge');
  p.zone = 'apartment'; assert.throws(() => run(p, { type: 'snack' }, 1000), /main office/); p.zone = 'office';
  assert.deepEqual(run(p, { type: 'snack' }, 1000).result, { healed: 8 }); assert.equal(p.ethics, 58);
  assert.throws(() => run(p, { type: 'snack' }, 61_000), /restocks in 60s/);
  assert.equal(run(p, { type: 'snack' }, 121_000).result.healed, 8);
  p.ethics = 100; assert.throws(() => run(p, { type: 'snack' }, 400_000), /already full/);
});

test('creating a character resets everything except the supplied identity', () => {
  const p = office(900); p.upgrades.push('monitor'); p.runStatus = 'ended';
  const out = run(p, { type: 'create_character', name: '  Jordan Case ', gender: 'female', appearance: { skin: 3, glasses: true, suitColor: 'nope' } }, 7, undefined);
  assert.equal(out.result.name, 'Jordan Case'); assert.equal(p.gold, 0); assert.deepEqual(p.upgrades, []); assert.equal(p.runStatus, 'active');
  assert.equal(p.skin, 3); assert.equal(p.glasses, true); assert.equal(p.suitColor, '#1f3a5f'); assert.equal(p.gender, 'female');
  assert.equal(run(p, { type: 'set_appearance', key: 'glasses', value: false }).result.value, false);
  assert.throws(() => run(p, { type: 'set_appearance', key: 'gold', value: 9 }), /Unknown appearance/);
  assert.throws(() => run(p, { type: 'set_zone', zone: 'moon' }), /Unknown location/);
  assert.equal(run(p, { type: 'set_practice_pack', id: 'bogus' }).result.id, 'mixed');
});

test('normalizeSave repairs new fields, replaceState preserves client-only keys and local seeds carry identity only', () => {
  const next = normalizeSave({ schemaVersion: 5, gold: 12, docReviewStartedAt: -5, hintScenarioId: 7, pos: 'x' });
  assert.equal(next.schemaVersion, 11); assert.equal(next.docReviewStartedAt, 0); assert.equal(next.hintScenarioId, null); assert.deepEqual(next.pos, { x: 6, y: 10 });
  assert.equal(normalizeSave({ schemaVersion: next.schemaVersion + 1 }), null);
  assert.equal(normalizeSave({ practicePack: 'canada-test' }).practicePack, 'canada');
  assert.deepEqual(normalizeSave({ packCorrect: [1], arcadeCredits: -2 }).packCorrect, {});
  replaceState(freshState()); state.pos = { x: 1, y: 2 };
  replaceState({ ...freshState(), gold: 5, pos: { x: 9, y: 9 } }, { preserve: ['pos'] });
  assert.equal(state.gold, 5); assert.deepEqual(state.pos, { x: 1, y: 2 });
  const items = new Map([['lawscape_save_v2', JSON.stringify({ name: 'Seed Name', gender: 'male', gold: 9999, skin: 2, upgrades: ['paralegal'] })]]);
  globalThis.localStorage = { getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, v), removeItem: (k) => items.delete(k) };
  try {
    const seed = readLocalSeed();
    assert.equal(seed.name, 'Seed Name'); assert.equal(seed.skin, 2); assert.equal('gold' in seed, false); assert.equal('upgrades' in seed, false);
    setPersistence('server');
    assert.equal(persistenceMode(), 'server'); assert.equal(save(), true);
    assert.equal(JSON.parse(items.get('lawscape_save_v2')).gold, 9999, 'server mode must not write the local save');
  } finally { setPersistence('local'); delete globalThis.localStorage; }
});

test('rule modules never read the browser clock or storage at import time', async () => {
  for (const file of ['js/economy.js', 'js/actions.js', 'js/apprenticeship.js', 'js/canada.js', 'js/lounge.js', 'js/paperstack.js', 'js/deposition-scene.js', 'js/data/mail.js', 'js/data/work.js', 'js/data/upgrades.js']) {
    const source = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.equal(source.includes('Date.now('), false, `${file} reads Date.now`);
    for (const line of source.split('\n')) {
      if (line.includes('localStorage')) assert.match(line, /^\s/, `${file} touches localStorage at module scope`);
    }
  }
});

test('Tailor charges once for a complete fitting, never for previews or invalid choices', () => {
  const p = office(99);
  const outfit = { outfit:'skirt', suitColor:PAL.suits[2], shirtColor:PAL.shirts[1], tieColor:PAL.ties[3] };
  const suit = { type:'buy_outfit', outfit };
  assert.throws(() => run(p, suit), /Tailor/);
  run(p, { type:'set_zone', zone:'tailor' });
  const before = structuredClone(p);
  assert.throws(() => run(p, suit), /1 more gold/);
  assert.throws(() => run(p, { ...suit, outfit:{...outfit, suitColor:'anything'} }), /catalog/);
  for (const key of Object.keys(outfit)) {
    assert.throws(() => run(p, { type:'set_appearance', key, value:outfit[key] }), /Tailor/);
  }
  assert.deepEqual(p, before);
  p.gold = 200;
  assert.equal(run(p, suit).result.cost, 100);
  for (const [key,value] of Object.entries(outfit)) assert.equal(p[key], value);
  assert.equal(run(p, suit).result.cost, 0);
  assert.equal(p.gold, 100);
});

test('after the opening, mixed practice rotates sources even when part of a level is read', () => {
  const p = freshState();
  p.casesDone = 3;
  const initial = practiceInbox(p, ALL_MAIL_SCENARIOS);
  assert.equal(p.practicePack, 'mixed');
  p.seen.push(initial.unread[0].id, initial.unread[1].id, initial.unread[4].id);
  const { unread, eligible } = practiceInbox(p, ALL_MAIL_SCENARIOS);
  const sources = rows => new Set(rows.map(row => row.sourceType));
  assert.deepEqual(sources(unread.slice(0, sources(unread).size)), sources(unread));
  assert.equal(new Set(unread.map(row => row.id)).size, eligible.length - 3);
});
