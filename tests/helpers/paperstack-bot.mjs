// A small greedy player for Paper Stack, so tests can produce real games that
// file lines without hand-crafting logs. Deterministic for a given seed.
import { STACK, PIECES, newStackRun, applyStackOp, cellsOf, fits } from '../../js/paperstack.js';

function evaluate(board, piece) {
  const grid = board.map((row) => row.slice());
  let landing = 0;
  for (const [x, y] of cellsOf(piece)) { grid[y][x] = piece.id; landing = Math.max(landing, STACK.rows - y); }
  const full = grid.filter((row) => row.every(Boolean)).length;
  let holes = 0, aggregate = 0, bumps = 0, prev = null;
  for (let x = 0; x < STACK.cols; x++) {
    let top = STACK.rows;
    for (let y = 0; y < STACK.rows; y++) if (grid[y][x]) { top = y; break; }
    const height = STACK.rows - top;
    for (let y = top + 1; y < STACK.rows; y++) if (!grid[y][x]) holes++;
    aggregate += height;
    if (prev !== null) bumps += Math.abs(height - prev);
    prev = height;
  }
  return full * 40 - holes * 12 - aggregate * 1.2 - bumps * 1.5 - landing * 2;
}

export function botLog(seed, { pieces = 60 } = {}) {
  const run = newStackRun(seed), log = [];
  const emit = (ch) => { log.push([run.tick, ch]); applyStackOp(run, ch); };
  for (let placed = 0; placed < pieces && run.status === 'running'; placed++) {
    let best = null;
    const id = run.piece.id;
    for (let rot = 0; rot < 4; rot++) {
      for (let x = -2; x < STACK.cols; x++) {
        let piece = { id, rot, x, y: 0 };
        if (!fits(run.board, piece)) continue;
        while (fits(run.board, { ...piece, y: piece.y + 1 })) piece = { ...piece, y: piece.y + 1 };
        const score = evaluate(run.board, piece);
        if (!best || score > best.score) best = { rot, x, score };
      }
    }
    if (!best) { emit('H'); continue; }
    for (let r = 0; r < best.rot && run.piece.rot !== best.rot; r++) emit('C');
    let guard = 0;
    while (run.piece.x !== best.x && guard++ < 12) emit(run.piece.x < best.x ? 'R' : 'L');
    emit('H');
  }
  return log;
}
