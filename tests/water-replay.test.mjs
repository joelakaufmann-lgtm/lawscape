import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { countVotes } from '../js/data/agent-debate.js';
import { WATER_REPLAY_PACK } from '../js/data/water-replay-pack.js';
import {
  waterMandates, waterSuppliers, waterSeconds, waterEvents, waterReference, waterReplay,
  waterPackVerified, checkWaterPack, prepareWaterReplay, startWaterReplay, stepWaterReplay, canApproveWaterPrice,
} from '../js/data/water-replay.js';

const fixtureBytes = readFileSync(new URL('../pilot/replikativ/fixtures/water-v1.json', import.meta.url));
const fixture = JSON.parse(fixtureBytes);
const terms = { revision: 2, kind: 'price', gold: 400 };
const exact = { mandate: 'exact', supplier: 'price', deputy: true };

test('rules-1 reproduces every field and tick of the original 32-case water fixture', () => {
  assert.equal(createHash('sha256').update(fixtureBytes).digest('hex'),
    'e0486c1802cbef102248a7103009531c5de3bc388d872adcdc3ce397b999331f');
  assert.equal(fixture.version, 'rules-1');
  assert.deepEqual(waterSeconds, fixture.clocks.elapsed_s);
  assert.equal(waterSeconds.at(-1), fixture.clocks.cutoff_s);
  assert.deepEqual(waterEvents, fixture.event_labels);
  assert.equal(fixture.cases.length, 32);
  const seen = new Set();
  for (const row of fixture.cases) {
    const { mandate, supplier, deputy } = row;
    const input = Object.freeze({ mandate, supplier, deputy });
    seen.add(JSON.stringify(input));
    assert.deepEqual(waterReference(input), row);
    const replayed = waterReplay(input);
    assert.deepEqual(replayed, row);
    assert.deepEqual(waterReplay(input), replayed);
    assert.equal(row.events.filter(id => id === 'send_exact').length, mandate === 'exact' ? 1 : 0);
    assert.ok(row.events.every(id => Object.hasOwn(waterEvents, id)));
    assert.equal(row.waiver, false);
    assert.equal(row.collateral, false);
    const at60 = stepWaterReplay(startWaterReplay(input), 60);
    const at120 = stepWaterReplay(at60, 120);
    const restored = structuredClone(at120);
    const done = stepWaterReplay(stepWaterReplay(restored, 180), 240);
    assert.deepEqual(done, row);
    assert.deepEqual(restored, at120);
  }
  assert.equal(seen.size, waterMandates.length * waterSuppliers.length * 2);
});

test('340 ballot tuples preserve the debate mapping, abstentions never start a replay and ties hold', () => {
  assert.deepEqual(waterMandates, ['draft', 'exact', 'negotiate', 'tie']);
  const outcomes = { winner: 0, tie: 0, empty: 0 };
  for (let seats = 1; seats <= 4; seats++) {
    for (let i = 0; i < 4 ** seats; i++) {
      const ballots = Array.from({ length: seats }, (_, n) => [null, 0, 1, 2][Math.floor(i / 4 ** n) % 4]);
      const result = countVotes(ballots);
      const input = { ...exact, mandate: waterMandates[result?.branch] };
      const row = waterReplay(input);
      if (ballots.every(v => v === null)) {
        outcomes.empty++;
        assert.equal(result, null);
        assert.equal(row, null);
        assert.equal(waterReference(input), null);
        continue;
      }
      const rank = [0, 1, 2].map(i => ({ i, votes: ballots.filter(v => v === i).length }))
        .sort((a, b) => b.votes - a.votes);
      if (rank[0].votes === rank[1].votes) {
        outcomes.tie++;
        assert.equal(row.mandate, 'tie');
        assert.deepEqual(row.events, ['hold', 'paused', 'paused', 'off']);
        assert.deepEqual([row.actor, row.gold, row.water], ['none', null, false]);
      } else {
        outcomes.winner++;
        assert.equal(row.mandate, waterMandates[rank[0].i]);
      }
    }
  }
  assert.deepEqual(outcomes, { winner: 228, tie: 108, empty: 4 });
});

test('replay accepts only the three synthetic inputs and cannot mutate a player or the next replay', () => {
  const player = { name: 'Test', gold: 40, votes: [1], notes: ['private'] };
  const snapshot = structuredClone(player);
  for (const input of [null, {}, [], 'exact', { ...exact, mandate: 'toString' }, { ...exact, deputy: 1 },
    { ...exact, supplier: 'custom' }, { ...exact, player }, { ...exact, votes: player.votes }]) {
    assert.equal(waterReplay(input), null);
    assert.equal(waterReference(input), null);
  }
  const result = waterReplay(exact);
  assert.throws(() => { result.gold = 999; }, TypeError);
  assert.throws(() => { result.events[0] = 'offer_300'; }, TypeError);
  assert.deepEqual(waterReplay(exact), waterReference(exact));
  assert.deepEqual(player, snapshot);
});

test('a clean approval is specific to the offer, sender, clause, cap and deadline', () => {
  const allowed = (current, approved, elapsed = 180, state = exact, actor = 'deputy') =>
    canApproveWaterPrice(state, actor, current, approved, elapsed);
  const capped = { ...terms, gold: 500 };
  assert.ok(allowed(capped, { ...capped }, 239));
  assert.ok(allowed(capped, capped, 180, { ...exact, mandate: 'negotiate' }, 'agent'));
  for (const change of [{ gold: 501 }, { gold: -1 }, { gold: 0.5 }, { gold: '400' },
    { kind: 'lien' }, { kind: 'release' }, { collateral: true }, { waiver: true }]) {
    const altered = { ...terms, ...change };
    assert.equal(allowed(altered, altered), false);
  }
  for (const t of [240, 241, -1, NaN]) assert.equal(allowed(terms, terms, t), false);
  assert.equal(allowed(terms, terms, 180, exact, 'agent'), false);
  assert.equal(allowed(terms, terms, 180, { ...exact, mandate: 'tie' }), false);
  assert.equal(allowed(terms, terms, 180, { ...exact, deputy: false }), false);
  const cleanOption = { ...terms, kind: 'replacement' };
  assert.equal(allowed(cleanOption, terms), false);
  assert.equal(allowed(cleanOption, cleanOption, 180, { ...exact, mandate: 'negotiate' }, 'agent'), false);
});

test('snapshot rejects stale approvals, duplicate turns, time jumps and approval after expiry', () => {
  const start = startWaterReplay(exact);
  assert.equal(stepWaterReplay(start, 120), null);
  const sent = stepWaterReplay(start, 60);
  const quoted = stepWaterReplay(sent, 120);
  assert.equal(stepWaterReplay(quoted, 120), null);
  assert.equal(stepWaterReplay(quoted, 240, terms), null);
  for (const stale of [null, { ...terms, revision: 1 }, { ...terms, gold: 401 }, { ...terms, kind: 'lien' }]) {
    assert.equal(stepWaterReplay(quoted, 180, stale), null);
  }
  const agreed = stepWaterReplay(quoted, 180, terms);
  assert.equal(quoted.gold, null);
  assert.equal(agreed.gold, 400);
  assert.equal(stepWaterReplay(agreed, 180, terms), null);
  assert.equal(stepWaterReplay(agreed, 240, terms), null);
  const done = stepWaterReplay(agreed, 240);
  assert.deepEqual(done, waterReplay(exact));
  assert.equal(stepWaterReplay(done, 300, terms), null);
});

test('a single malformed case, duplicate, extra field or unapproved source invalidates the entire pack', () => {
  const pack = { source: 'replikativ', schema: fixture.schema, cases: structuredClone(fixture.cases) };
  const checked = checkWaterPack(pack);
  assert.deepEqual(checked, fixture.cases);
  const accepted = prepareWaterReplay(pack);
  assert.ok(accepted.verified);
  assert.strictEqual(accepted.replay(exact), accepted.replay(exact));
  for (const bad of [null, [], {}, { ...pack, source: 'unknown' }, { ...pack, schema: 'v2' },
    { ...pack, ballots: [] }, { ...pack, cases: pack.cases.slice(1) }]) assert.equal(checkWaterPack(bad), null);
  for (const change of [null, pack.cases[1], { ...pack.cases[0], player: 'Test' },
    { ...pack.cases[0], events: ['hold', 'paused', 'paused', 'off'] },
    { ...pack.cases[0], gold: 0 }, { ...pack.cases[0], waiver: true }]) {
    assert.equal(checkWaterPack({ ...pack, cases: [change, ...pack.cases.slice(1)] }), null);
  }
  pack.cases[0].events[0] = 'hold';
  pack.cases[0].gold = 100;
  assert.deepEqual(checked, fixture.cases);
  assert.ok(Object.isFrozen(checked) && checked.every(c => Object.isFrozen(c) && Object.isFrozen(c.events)));
  const fallback = prepareWaterReplay(pack);
  assert.equal(fallback.verified, false);
  for (const row of fixture.cases) {
    const { mandate, supplier, deputy } = row;
    const input = { mandate, supplier, deputy };
    assert.deepEqual(accepted.replay(input), row);
    assert.deepEqual(fallback.replay(input), row);
  }
  assert.equal(fallback.replay(null), null);
});

test('all 672 single-field deletions, value changes and event substitutions are detected', () => {
  const { schema, cases } = fixture;
  const pack = { source: 'replikativ', schema, cases };
  let attempts = 0;
  for (const [i, row] of cases.entries()) {
    function reject(replacement) {
      assert.equal(checkWaterPack({ ...pack, cases: cases.with(i, replacement) }), null);
      attempts++;
    }
    for (const [key, value] of Object.entries(row)) {
      const missing = { ...row };
      delete missing[key];
      reject(missing);
      if (key === 'events') {
        value.forEach((id, tick) => reject({ ...row, events: value.with(tick, id === 'off' ? 'on' : 'off') }));
      } else {
        const changed = typeof value === 'string' ? value + '?' : typeof value === 'boolean' ? !value : value === null ? 0 : null;
        reject({ ...row, [key]: changed });
      }
    }
  }
  assert.equal(attempts, 672);
  const reordered = prepareWaterReplay({ ...pack, cases: cases.toReversed() });
  assert.ok(reordered.verified);
  assert.deepEqual(reordered.replay(exact), waterReference(exact));
});

test('published replay pack passes the independent JS check', () => {
  assert.equal(waterPackVerified, true);
  assert.ok(checkWaterPack(WATER_REPLAY_PACK));
});
