// Paper Stack — Shannon’s second arcade cabinet. Falling-block rules with the
// pieces drawn as reams, folders and law books stacked into an in-tray. Pure
// and deterministic: a seed and a log of (tick, op) pairs reproduce a whole
// game, so the server can replay what the browser played before paying out.
// js/ui/paperstack.js draws and drives it.

import { rng } from './arcade.js';

export const STACK = {
  title: 'Paper Stack',
  cols: 10,
  rows: 18,
  tickHz: 60,
  lockDelayTicks: 30,                 // ticks a resting piece waits before it is filed
  gravity: [48, 43, 38, 33, 28, 23, 18, 13, 8, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2], // ticks per row, by level
  linesPerLevel: 10,
  lineScore: [0, 100, 300, 500, 800], // × (level + 1)
  softDropBonus: 1,                   // per cell
  hardDropBonus: 2,                   // per cell
  maxTicks: 72_000,                   // twenty minutes at 60 Hz
  maxOps: 8_000,
  maxLogChars: 32_000,
};

// Seven pieces from the shapes every player knows, dressed as office paper.
const SHAPES = [
  null,
  { name: 'Ream of paper', size: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]], color: '#f1e9d2' },
  { name: 'Casebook', size: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]], color: '#7a2534' },
  { name: 'Binder', size: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]], color: '#24416b' },
  { name: 'Manila folder', size: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]], color: '#d9b982' },
  { name: 'Red-rope folder', size: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]], color: '#c46a5a' },
  { name: 'Bound brief', size: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]], color: '#3f7a5c' },
  { name: 'Treatise', size: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]], color: '#5b6f8c' },
];
function rotateCells(cells, size) { return cells.map(([x, y]) => [size - 1 - y, x]); }
export const PIECES = SHAPES.map((shape, id) => {
  if (!shape) return null;
  const rotations = [shape.cells];
  for (let r = 1; r < 4; r++) rotations.push(shape.id === 2 ? shape.cells : rotateCells(rotations[r - 1], shape.size));
  return { id, ...shape, rotations: id === 2 ? [shape.cells, shape.cells, shape.cells, shape.cells] : rotations };
});
const KICKS = [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1]];
const OPS = 'LRCWDH';

export function cellsOf(piece) {
  return PIECES[piece.id].rotations[piece.rot].map(([x, y]) => [piece.x + x, piece.y + y]);
}
export function fits(board, piece) {
  for (const [x, y] of cellsOf(piece)) {
    if (x < 0 || x >= STACK.cols || y < 0 || y >= STACK.rows) return false;
    if (board[y][x]) return false;
  }
  return true;
}
function emptyRow() { return new Array(STACK.cols).fill(0); }
function draw(run) {
  if (!run.bag.length) {
    run.bag = [1, 2, 3, 4, 5, 6, 7];
    for (let i = run.bag.length - 1; i > 0; i--) { const j = Math.floor(run.random() * (i + 1)); [run.bag[i], run.bag[j]] = [run.bag[j], run.bag[i]]; }
  }
  return run.bag.pop();
}
function spawn(run) {
  const id = run.next.shift();
  run.next.push(draw(run));
  run.piece = { id, rot: 0, x: Math.floor((STACK.cols - PIECES[id].size) / 2), y: 0 };
  run.fallTimer = 0; run.lockTimer = 0; run.pieces += 1;
  if (!fits(run.board, run.piece)) { run.status = 'over'; return false; }
  return true;
}

export function newStackRun(seed = 1) {
  const run = {
    seed: seed >>> 0, status: 'running', tick: 0,
    board: Array.from({ length: STACK.rows }, emptyRow),
    piece: null, next: [], bag: [], random: rng(seed >>> 0),
    fallTimer: 0, lockTimer: 0, score: 0, lines: 0, level: 0, filed: 0, pieces: 0, ops: 0,
  };
  for (let i = 0; i < 3; i++) run.next.push(draw(run));
  spawn(run);
  return run;
}

export function gravityTicks(level) { return STACK.gravity[Math.min(level, STACK.gravity.length - 1)]; }
function resting(run) { return !fits(run.board, { ...run.piece, y: run.piece.y + 1 }); }
export function ghostY(run) {
  let y = run.piece.y;
  while (fits(run.board, { ...run.piece, y: y + 1 })) y++;
  return y;
}
function tryMove(run, dx, dy) {
  const moved = { ...run.piece, x: run.piece.x + dx, y: run.piece.y + dy };
  if (!fits(run.board, moved)) return false;
  run.piece = moved;
  if (dy === 0) run.lockTimer = 0;
  return true;
}
function tryRotate(run, dir) {
  const rot = (run.piece.rot + dir + 4) % 4;
  for (const [kx, ky] of KICKS) {
    const turned = { ...run.piece, rot, x: run.piece.x + kx, y: run.piece.y + ky };
    if (fits(run.board, turned)) { run.piece = turned; run.lockTimer = 0; return true; }
  }
  return false;
}

// File the piece: write it to the board, clear full rows, score, spawn the next.
function lockPiece(run) {
  for (const [x, y] of cellsOf(run.piece)) run.board[y][x] = run.piece.id;
  const cleared = [];
  for (let y = 0; y < STACK.rows; y++) {
    if (run.board[y].every(Boolean)) cleared.push({ y, cells: run.board[y].slice() });
  }
  if (cleared.length) {
    const kept = run.board.filter((_, y) => !cleared.some((row) => row.y === y));
    while (kept.length < STACK.rows) kept.unshift(emptyRow());
    run.board = kept;
    run.score += STACK.lineScore[cleared.length] * (run.level + 1);
    run.lines += cleared.length;
    run.filed += 1;
  }
  const level = Math.floor(run.lines / STACK.linesPerLevel);
  const levelUp = level > run.level;
  run.level = level;
  const alive = spawn(run);
  return { locked: true, cleared, levelUp, over: !alive };
}

// One input. Returns what happened so the view can animate it.
export function applyStackOp(run, op) {
  const none = { locked: false, cleared: [], levelUp: false, over: run.status !== 'running' };
  if (run.status !== 'running' || !OPS.includes(op)) return none;
  run.ops += 1;
  switch (op) {
    case 'L': tryMove(run, -1, 0); return none;
    case 'R': tryMove(run, 1, 0); return none;
    case 'C': tryRotate(run, 1); return none;
    case 'W': tryRotate(run, -1); return none;
    case 'D': if (tryMove(run, 0, 1)) { run.score += STACK.softDropBonus; run.fallTimer = 0; } return none;
    case 'H': {
      let dropped = 0;
      while (tryMove(run, 0, 1)) dropped++;
      run.score += dropped * STACK.hardDropBonus;
      return lockPiece(run);
    }
    default: return none;
  }
}

// One sixtieth of a second: gravity, or the lock delay while the piece rests.
export function tickStack(run) {
  if (run.status !== 'running') return { locked: false, cleared: [], levelUp: false, over: true };
  run.tick += 1;
  if (resting(run)) {
    run.lockTimer += 1;
    if (run.lockTimer >= STACK.lockDelayTicks) return lockPiece(run);
    return { locked: false, cleared: [], levelUp: false, over: false };
  }
  run.fallTimer += 1;
  if (run.fallTimer >= gravityTicks(run.level)) { run.fallTimer = 0; tryMove(run, 0, 1); }
  return { locked: false, cleared: [], levelUp: false, over: false };
}

// ---- Log codec -------------------------------------------------------------
// `[[tick, op], ...]` ⇄ "<delta tick in base 36><op>" tokens, e.g. "0L5RzH".
export function encodeStackLog(entries) {
  let prev = 0, out = '';
  for (const [tick, op] of entries) { out += (tick - prev).toString(36) + op; prev = tick; }
  return out;
}
export function decodeStackLog(text) {
  if (typeof text !== 'string' || text.length > STACK.maxLogChars) throw new Error('bad log');
  if (!/^(?:[0-9a-z]+[LRCWDH])*$/.test(text)) throw new Error('bad log');
  const entries = [];
  let tick = 0;
  for (const match of text.matchAll(/([0-9a-z]+)([LRCWDH])/g)) {
    tick += parseInt(match[1], 36);
    if (!Number.isFinite(tick) || tick > STACK.maxTicks) throw new Error('bad log');
    entries.push([tick, match[2]]);
    if (entries.length > STACK.maxOps) throw new Error('bad log');
  }
  return entries;
}

// Replay a logged game from its seed. An op logged at tick t is applied after
// exactly t ticks; after the last op the pieces fall on their own until the
// tray overflows. Throws if the log is malformed or the game never ends.
export function replayPaperStack(seed, logText) {
  const log = decodeStackLog(logText);
  const run = newStackRun(seed);
  let i = 0;
  while (run.status === 'running') {
    while (i < log.length && log[i][0] <= run.tick && run.status === 'running') applyStackOp(run, log[i++][1]);
    if (run.status !== 'running') break;
    if (run.tick >= STACK.maxTicks) throw new Error('That game ran too long to verify.');
    tickStack(run);
  }
  return { score: run.score, lines: run.lines, level: run.level, ticks: run.tick, filed: run.filed, pieces: run.pieces };
}

// ---- Local best (per browser; the online firm keeps the real board) --------
const BEST_KEY = 'lawscape_paperstack_best_v1';
let sessionBest = 0;
export function readStackBest() {
  try {
    const saved = Number.parseInt(localStorage.getItem(BEST_KEY) || '0', 10);
    if (Number.isFinite(saved) && saved > sessionBest) sessionBest = saved;
  } catch { /* storage unavailable: keep the session value */ }
  return sessionBest;
}
export function recordStackScore(score) {
  const best = readStackBest();
  if (!Number.isFinite(score) || score <= best) return { best, isNew: false };
  sessionBest = Math.floor(score);
  try { localStorage.setItem(BEST_KEY, String(sessionBest)); } catch { /* session only */ }
  return { best: sessionBest, isNew: true };
}
