import test from 'node:test';
import assert from 'node:assert/strict';
import { ZEN, ZEN_PATTERNS, ACROSS, DOWN, FALLING, RISING, SMOOTH, newGarden, rake, brush, isStone, directionFromDrag, targetAt, zenScore, zenSettled } from '../js/zengarden.js';
import { applyAction } from '../js/actions.js';
import { freshState } from '../js/state.js';
import { ZEN_COOLDOWN_MS, ZEN_ETHICS_RESTORE } from '../js/data/work.js';
import { ZONES } from '../js/world/zones.js';

test('a fresh tray is smooth sand with stones the rake cannot comb', () => {
  for (let i = 0; i < ZEN_PATTERNS.length; i++) {
    const garden = newGarden(i);
    assert.equal(garden.cells.length, ZEN.cols * ZEN.rows);
    assert.ok(garden.cells.every((cell) => cell === SMOOTH));
    assert.ok(garden.stones.length >= 1);
    const stone = garden.stones[0];
    assert.equal(rake(garden, stone.x, stone.y, ACROSS), false);
    assert.equal(rake(garden, -1, 0, ACROSS), false);
    assert.equal(rake(garden, 0, 0, SMOOTH), false);
    assert.equal(zenSettled(garden), false);
  }
  assert.equal(newGarden(-1).patternIndex, ZEN_PATTERNS.length - 1, 'pattern index wraps');
});

test('drag direction maps to the four groove directions regardless of which way the rake travels', () => {
  assert.equal(directionFromDrag(10, 0), ACROSS); assert.equal(directionFromDrag(-10, 0), ACROSS);
  assert.equal(directionFromDrag(0, 10), DOWN); assert.equal(directionFromDrag(0, -10), DOWN);
  assert.equal(directionFromDrag(8, 8), FALLING); assert.equal(directionFromDrag(-8, -8), FALLING);
  assert.equal(directionFromDrag(8, -8), RISING); assert.equal(directionFromDrag(-8, 8), RISING);
  assert.equal(directionFromDrag(0, 0), SMOOTH);
});

test('every pattern can be settled by combing each cell as asked, and scores rise as it is', () => {
  for (let i = 0; i < ZEN_PATTERNS.length; i++) {
    const garden = newGarden(i);
    let previous = zenScore(garden);
    for (let y = 0; y < garden.rows; y++) for (let x = 0; x < garden.cols; x++) {
      if (isStone(garden, x, y)) continue;
      const want = targetAt(garden, x, y);
      assert.ok([ACROSS, DOWN, FALLING, RISING].includes(want));
      assert.equal(rake(garden, x, y, want), true);
      assert.equal(rake(garden, x, y, want), false, 'combing the same way twice changes nothing');
      assert.ok(zenScore(garden) >= previous); previous = zenScore(garden);
    }
    assert.equal(zenScore(garden), 1);
    assert.equal(zenSettled(garden), true);
  }
});

test('settling the garden restores a little Ethics in Linda’s office, once per cooldown', () => {
  const player = { ...freshState(), name: 'Zen', zone: 'linda_office', ethics: 50 };
  const first = applyAction(player, { type: 'zen_garden' }, { now: 1_000_000 });
  assert.equal(first.result.healed, ZEN_ETHICS_RESTORE); assert.equal(player.ethics, 50 + ZEN_ETHICS_RESTORE);
  const second = applyAction(player, { type: 'zen_garden' }, { now: 1_000_000 + 1000 });
  assert.equal(second.result.healed, 0); assert.ok(second.result.waitMs > 0);
  const later = applyAction(player, { type: 'zen_garden' }, { now: 1_000_000 + ZEN_COOLDOWN_MS + 1 });
  assert.equal(later.result.healed, ZEN_ETHICS_RESTORE);
  assert.throws(() => applyAction({ ...player, zone: 'office' }, { type: 'zen_garden' }, { now: 9e6 }), /Linda/);
  assert.ok(ZONES.linda_office.props.some((prop) => prop.type === 'zengarden' && prop.interact?.action === 'zen_garden'));
});

test('opening Jim’s conflicted file is an immediate disbarment, only in his office', () => {
  const player = { ...freshState(), name: 'Curious', zone: 'corner_office', ethics: 100 };
  assert.throws(() => applyAction({ ...player, zone: 'office' }, { type: 'open_conflicted_file' }, { now: 5 }), /corner office/);
  const out = applyAction(player, { type: 'open_conflicted_file' }, { now: 5 });
  assert.equal(out.result.disbarred, true); assert.equal(out.ended, true);
  assert.equal(player.ethics, 0); assert.equal(player.runStatus, 'ended');
  assert.throws(() => applyAction(player, { type: 'open_conflicted_file' }, { now: 6 }), /ended/);
  const cabinet = ZONES.corner_office.props.find((prop) => prop.type === 'filecabinet');
  assert.equal(cabinet.interact.action, 'conflict_files');
});

test('room changes: fridge by the filing cabinets, Linda’s treadmill routine, a firm board on the Associates’ Floor', () => {
  const office = ZONES.office;
  const fridge = office.props.find((prop) => prop.type === 'fridge');
  const filing = office.props.find((prop) => prop.type === 'filingstation');
  assert.equal(fridge.x, 1, 'against the west wall');
  assert.ok(Math.abs(fridge.y - filing.y) <= 2 && Math.abs(fridge.x - filing.x) <= 1, 'next to the filing cabinets');
  const linda = ZONES.linda_office;
  const routine = linda.npcs.find((npc) => npc.id === 'linda').routine;
  const treadmill = linda.props.find((prop) => prop.type === 'treadmill');
  assert.ok(routine.spot.x === treadmill.x && routine.spot.y >= treadmill.y && routine.spot.y <= treadmill.y + 1, 'she walks on the treadmill itself');
  assert.ok(routine.forMs > 0 && routine.everyMs > routine.forMs);
  const board=ZONES.associates.props.find(p=>p.interact?.action==='high_scores');
  assert.equal(board.type,'hourswall');
  assert.equal(board.x,0);
  assert.deepEqual(board.interact.standAt,{x:1,y:6});
});

test('the brush smooths one patch while leaving stones and adjacent grooves intact', () => {
  const garden = newGarden();
  for (let x = 0; x < 3; x++) rake(garden, x, 0, ACROSS);
  const score = zenScore(garden);
  assert.ok(brush(garden, 1, 0));
  assert.deepEqual(garden.cells.slice(0, 3), [ACROSS, SMOOTH, ACROSS]);
  assert.ok(zenScore(garden) < score);
  const stone = garden.stones[0];
  for (const [x,y] of [[1,0],[-1,0],[stone.x,stone.y]]) assert.equal(brush(garden, x, y), false);
  assert.equal(garden.strokes, 4);
});
