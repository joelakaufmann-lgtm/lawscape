import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STACK, PIECES, newStackRun, applyStackOp, tickStack, gravityTicks, ghostY, encodeStackLog, decodeStackLog, replayPaperStack, readStackBest, recordStackScore,
} from '../js/paperstack.js';
import { ZONES } from '../js/world/zones.js';
import { PROPS } from '../js/world/props.js';
import { botLog } from './helpers/paperstack-bot.mjs';

test('Shannon’s has two cabinets sharing the arcade chassis and no conversation tables', () => {
  const cabinets = ZONES.sidebar.props.filter((prop) => prop.type === 'arcade');
  assert.deepEqual(cabinets.map((prop) => [prop.game, prop.interact.action]), [['dash', 'arcade'], ['stack', 'paperstack']]);
  assert.equal(ZONES.sidebar.props.some((prop) => prop.type === 'topictable'), false);
  assert.equal(PROPS.topictable, undefined);
  assert.ok(PROPS.arcade.solid);
});

test('seven pieces with four rotations each; the casebook never turns', () => {
  assert.equal(PIECES.filter(Boolean).length, 7);
  for (const piece of PIECES.filter(Boolean)) {
    assert.equal(piece.rotations.length, 4);
    for (const rot of piece.rotations) assert.equal(rot.length, 4);
  }
  assert.deepEqual(PIECES[2].rotations[1], PIECES[2].rotations[0]);
  assert.notDeepEqual(PIECES[1].rotations[1], PIECES[1].rotations[0]);
});

test('a new run spawns a piece from a seeded seven-bag with three previews', () => {
  const a = newStackRun(7), b = newStackRun(7), c = newStackRun(8);
  assert.equal(a.status, 'running'); assert.equal(a.next.length, 3);
  assert.deepEqual([a.piece.id, ...a.next], [b.piece.id, ...b.next]);
  assert.notDeepEqual([a.piece.id, ...a.next, ...a.bag], [c.piece.id, ...c.next, ...c.bag]);
  const seen = new Set([a.piece.id, ...a.next, ...a.bag]);
  assert.equal(seen.size, 7, 'the first bag holds every piece once');
});

test('gravity pulls a piece down by the level table and the lock delay files it', () => {
  const run = newStackRun(3);
  const y0 = run.piece.y;
  for (let i = 0; i < gravityTicks(0); i++) tickStack(run);
  assert.equal(run.piece.y, y0 + 1);
  assert.equal(gravityTicks(0), 48); assert.equal(gravityTicks(99), 2);
  const gy = ghostY(run);
  run.piece = { ...run.piece, y: gy };
  const pieces = run.pieces;
  for (let i = 0; i < STACK.lockDelayTicks - 1; i++) assert.equal(tickStack(run).locked, false);
  assert.equal(tickStack(run).locked, true);
  assert.equal(run.pieces, pieces + 1, 'the next piece spawned');
});

test('a hard drop into a prepared gap files one row and scores it with the drop bonus', () => {
  const run = newStackRun(11);
  const bottom = STACK.rows - 1;
  run.board[bottom] = run.board[bottom].map((_, x) => (x >= 3 && x <= 6 ? 0 : 2));
  run.piece = { id: 1, rot: 0, x: 3, y: 0 };
  const out = applyStackOp(run, 'H');
  assert.equal(out.locked, true); assert.equal(out.cleared.length, 1); assert.equal(out.cleared[0].y, bottom);
  assert.equal(run.lines, 1); assert.equal(run.filed, 1);
  assert.equal(run.score, STACK.lineScore[1] * 1 + (bottom - 1) * STACK.hardDropBonus);
  assert.ok(run.board[bottom].every((cell) => cell === 0), 'the filed row is gone and the rest fell');
});

test('rotation kicks off the wall; moves that do not fit are ignored', () => {
  const run = newStackRun(5);
  run.piece = { id: 1, rot: 1, x: -1, y: 0 };
  applyStackOp(run, 'W');
  assert.equal(run.piece.rot, 0); assert.equal(run.piece.x, 0, 'kicked one column right');
  for (let i = 0; i < 20; i++) applyStackOp(run, 'L');
  assert.equal(run.piece.x, 0);
  for (let i = 0; i < 20; i++) applyStackOp(run, 'R');
  assert.equal(run.piece.x, STACK.cols - 4);
  assert.equal(applyStackOp(run, '?').locked, false);
});

test('lines filed raise the level every ten and a blocked spawn ends the run', () => {
  const run = newStackRun(9);
  run.lines = 9; run.level = 0;
  const bottom = STACK.rows - 1;
  run.board[bottom] = run.board[bottom].map((_, x) => (x >= 3 && x <= 6 ? 0 : 3));
  run.piece = { id: 1, rot: 0, x: 3, y: 0 };
  const out = applyStackOp(run, 'H');
  assert.equal(out.levelUp, true); assert.equal(run.level, 1);
  const tall = newStackRun(9);
  for (let y = 1; y < STACK.rows; y++) tall.board[y] = tall.board[y].map((_, x) => (x === 0 ? 0 : 4));
  const end = applyStackOp(tall, 'H');
  assert.equal(end.over, true); assert.equal(tall.status, 'over');
  assert.equal(applyStackOp(tall, 'L').over, true);
  assert.equal(tickStack(tall).over, true);
});

test('the log codec round-trips and rejects garbage, floods and games that never end', () => {
  const entries = [[0, 'L'], [5, 'R'], [40, 'H'], [40, 'C'], [1295, 'D']];
  const text = encodeStackLog(entries);
  assert.equal(text, '0L5RzH0CyvD');
  assert.deepEqual(decodeStackLog(text), entries);
  assert.deepEqual(decodeStackLog(''), []);
  for (const bad of ['XX', '0l', '0L5', 'zzzzH', '0L'.repeat(STACK.maxOps + 1), 'a'.repeat(STACK.maxLogChars + 1)]) assert.throws(() => decodeStackLog(bad), bad.slice(0, 8));
});

test('the same seed and log replay to the same game, and the bot files lines', () => {
  const seed = 2026;
  const log = botLog(seed, { pieces: 60 });
  const text = encodeStackLog(log);
  const a = replayPaperStack(seed, text), b = replayPaperStack(seed, text);
  assert.deepEqual(a, b);
  assert.ok(a.lines >= 2, `the bot filed ${a.lines} lines`);
  assert.ok(a.score >= STACK.lineScore[1] * a.lines);
  assert.ok(a.ticks > 0 && a.ticks <= STACK.maxTicks);
  const other = replayPaperStack(seed + 1, text);
  assert.notDeepEqual(other, a, 'a different seed deals different pieces');
  // A live game: ops applied between ticks replay identically.
  const live = newStackRun(77), liveLog = [];
  const ops = 'LRCWDH';
  let k = 0;
  while (live.status === 'running' && live.tick < 3000) {
    if (live.tick % 7 === 0) { const ch = ops[k++ % ops.length]; liveLog.push([live.tick, ch]); applyStackOp(live, ch); }
    tickStack(live);
  }
  while (live.status === 'running') tickStack(live);
  const replayed = replayPaperStack(77, encodeStackLog(liveLog));
  assert.deepEqual(replayed, { score: live.score, lines: live.lines, level: live.level, ticks: live.tick, filed: live.filed, pieces: live.pieces });
});

test('an idle game ends on its own well inside the tick budget, and ops after the end are ignored', () => {
  const idle = replayPaperStack(1, '');
  assert.ok(idle.ticks < STACK.maxTicks && idle.lines === 0 && idle.pieces > 5, JSON.stringify(idle));
  const late = replayPaperStack(1, encodeStackLog([[STACK.maxTicks, 'L']]));
  assert.deepEqual(late, idle, 'an op logged after the overflow changes nothing');
  assert.throws(() => replayPaperStack(1, 'zzzzH'), /bad log/);
});

test('the Paper Stack best score persists locally and survives blocked storage', () => {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  try {
    assert.equal(recordStackScore(1200).isNew, true);
    assert.equal(recordStackScore(800).isNew, false);
    assert.equal(readStackBest(), 1200);
    globalThis.localStorage.setItem = () => { throw new Error('quota'); };
    assert.equal(recordStackScore(3000).best, 3000);
  } finally { delete globalThis.localStorage; }
});
