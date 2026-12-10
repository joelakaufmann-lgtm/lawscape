// Paper Stack view: draws the in-tray into a canvas inside the shared panel
// and maps keyboard / touch input onto the pure rules in js/paperstack.js.
// Every input is logged with its tick so the finished game can be replayed
// and verified by the server before it pays out.

import { STACK, PIECES, newStackRun, applyStackOp, tickStack, ghostY, encodeStackLog, readStackBest, recordStackScore } from '../paperstack.js';
import { PAL, shade } from '../engine/palette.js';
import { ARCADE_PLAY_COST, ARCADE_ROUNDS_PER_PLAY, PAPERSTACK_GOLD_PER_LINE, PAPERSTACK_DAILY_CAP } from '../data/work.js';

const W = 640, H = 400, CELL = 20, WELL_X = 70, WELL_Y = 24; // the well is 200 × 360
const TICK = 1 / STACK.tickHz, DAS_DELAY = 10, DAS_RATE = 3, SOFT_RATE = 2;

// `startRound` resolves with `{ seed }` from the server (or the local reducer);
// `submitResult({ seed, log })` resolves with the verified payout. Without
// them (tests, previews) the cabinet plays for free and pays nothing.
export function mountPaperStack(body, { credits = () => Infinity, gold = () => 0, best: bestOf = null, insertCoin = null, startRound = null, submitResult = null, onClose = () => {} } = {}) {
  body.innerHTML = `
    <div class="arcade stack">
      <div class="arcade-bezel">
        <canvas id="stack-canvas" width="${W}" height="${H}" aria-label="Paper Stack game screen" role="img"></canvas>
      </div>
      <div class="arcade-controls">
        <p class="arcade-help"><kbd>←</kbd><kbd>→</kbd> slide · <kbd>↑</kbd>/<kbd>X</kbd> turn · <kbd>Z</kbd> turn back · <kbd>↓</kbd> nudge down · <kbd>Space</kbd> drop and file · <kbd>P</kbd> pause. ${PAPERSTACK_GOLD_PER_LINE} gold per line filed, up to ${PAPERSTACK_DAILY_CAP} a day.</p>
        <div class="stack-touch">
          <button type="button" id="stack-left" aria-label="Move left">◀</button>
          <button type="button" id="stack-rotate" aria-label="Rotate">⟳</button>
          <button type="button" id="stack-right" aria-label="Move right">▶</button>
          <button type="button" id="stack-down" aria-label="Soft drop">▼</button>
          <button type="button" id="stack-drop" aria-label="Hard drop">File</button>
        </div>
        <div class="arcade-coin">
          <span>Credits: <b id="stack-credits">0</b></span>
          <button type="button" id="stack-insert">Insert ${ARCADE_PLAY_COST} gold · ${ARCADE_ROUNDS_PER_PLAY} rounds</button>
        </div>
      </div>
      <p id="stack-status" class="arcade-status" role="status"></p>
    </div>`;

  const canvas = body.querySelector('#stack-canvas');
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  canvas.width = W * dpr; canvas.height = H * dpr;
  const status = body.querySelector('#stack-status');

  let run = null, log = [], seed = 0, phase = 'idle', paused = false, starting = false, submitted = false, lastResult = null;
  let best = Math.max(readStackBest(), bestOf ? bestOf() : 0);
  let last = performance.now(), acc = 0, raf = 0;
  const held = { L: false, R: false, D: false }; let dasDir = null, dasTicks = 0, softTicks = 0;
  const effects = [];

  const creditsEl = body.querySelector('#stack-credits'), insertBtn = body.querySelector('#stack-insert');
  function refreshCoin() {
    const n = credits();
    creditsEl.textContent = Number.isFinite(n) ? String(n) : '∞';
    insertBtn.hidden = !insertCoin;
    insertBtn.disabled = !insertCoin || n > 0 || gold() < ARCADE_PLAY_COST;
  }
  insertBtn.addEventListener('click', () => {
    if (!insertCoin) return;
    insertBtn.disabled = true;
    Promise.resolve(insertCoin()).then(refreshCoin, refreshCoin);
  });
  refreshCoin();

  function handle(outcome, t) {
    if (!outcome) return;
    if (outcome.cleared?.length) effects.push({ type: 'clear', rows: outcome.cleared.map((row) => row.y), n: outcome.cleared.length, t0: t });
    if (outcome.levelUp) effects.push({ type: 'level', level: run.level, t0: t });
    if (outcome.over && phase === 'playing') finish();
  }
  // Every input goes through here: log it against the current tick, then apply it.
  function op(ch) {
    if (!run || run.status !== 'running' || paused || phase !== 'playing') return;
    log.push([run.tick, ch]);
    handle(applyStackOp(run, ch), performance.now() / 1000);
  }

  function begin(newSeed) {
    seed = newSeed >>> 0; run = newStackRun(seed); log = []; phase = 'playing'; paused = false; submitted = false; lastResult = null; acc = 0;
    effects.length = 0; status.textContent = '';
  }
  function startOrDrop() {
    if (phase === 'playing') { if (paused) paused = false; else op('H'); return; }
    if (starting) return;
    if (!startRound) { begin(Date.now() & 0x7fffffff); return; }
    starting = true;
    Promise.resolve(startRound()).then((res) => begin(res?.seed ?? 1)).catch(() => {}).finally(() => { starting = false; refreshCoin(); });
  }
  function finish() {
    phase = 'over';
    const local = recordStackScore(run.score);
    best = Math.max(best, local.best);
    const next = credits() > 0 ? 'Press Space to play again.' : `Out of credits. Insert ${ARCADE_PLAY_COST} gold for ${ARCADE_ROUNDS_PER_PLAY} more rounds.`;
    if (!submitResult) { status.textContent = `Desk overflow at ${run.lines} lines filed, ${run.score} points.${local.isNew ? ' New personal best!' : ''} ${next}`; refreshCoin(); return; }
    if (submitted) return;
    submitted = true;
    status.textContent = 'Filing the game with the clerk…';
    Promise.resolve(submitResult({ seed, log: encodeStackLog(log) })).then((result) => {
      lastResult = result;
      if (result?.best?.score) best = Math.max(best, result.best.score);
      const pay = result.paid > 0 ? `+${result.paid} gold.` : 'no gold this time.';
      const cap = result.capped ? ' Today’s cap is reached; the rest was practice.' : '';
      status.textContent = `Filed ${result.lines} line${result.lines === 1 ? '' : 's'} for ${pay}${cap}${result.isNewBest ? ' New personal best!' : ''} ${next}`;
    }).catch((error) => {
      status.textContent = /Start a round/.test(error?.message || '') ? `Already filed. ${next}` : `${error?.message || 'The clerk could not verify that game.'} ${next}`;
    }).finally(refreshCoin);
  }

  const KEYS = { ArrowLeft: 'L', ArrowRight: 'R', ArrowDown: 'D', ArrowUp: 'C', x: 'C', X: 'C', z: 'W', Z: 'W', ' ': 'H', p: 'P', P: 'P', a: 'L', A: 'L', d: 'R', D: 'R', s: 'D', S: 'D', w: 'C', W: 'C' };
  const onKey = (event) => {
    if (!canvas.isConnected) return;
    const ch = KEYS[event.key];
    if (!ch) return;
    event.preventDefault(); event.stopPropagation();
    const down = event.type === 'keydown';
    if (ch === 'L' || ch === 'R') {
      held[ch] = down;
      if (down && !event.repeat) { op(ch); dasDir = ch; dasTicks = 0; }
      if (!down && dasDir === ch) dasDir = held.L ? 'L' : held.R ? 'R' : null;
      return;
    }
    if (ch === 'D') { held.D = down; if (down && !event.repeat) { op('D'); softTicks = 0; } return; }
    if (!down || event.repeat) return;
    if (ch === 'P') { if (phase === 'playing') paused = !paused; return; }
    if (ch === 'H') { startOrDrop(); return; }
    op(ch);
  };
  // Capture phase so world movement keys never reach the map while playing.
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('keyup', onKey, true);
  canvas.addEventListener('pointerdown', (event) => { event.preventDefault(); if (phase !== 'playing') startOrDrop(); else if (paused) paused = false; });
  const button = (id, down, up = null) => {
    const el = body.querySelector(id);
    el.addEventListener('pointerdown', (event) => { event.preventDefault(); down(); });
    if (up) for (const type of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(type, up);
  };
  button('#stack-left', () => { op('L'); held.L = true; dasDir = 'L'; dasTicks = 0; }, () => { held.L = false; if (dasDir === 'L') dasDir = null; });
  button('#stack-right', () => { op('R'); held.R = true; dasDir = 'R'; dasTicks = 0; }, () => { held.R = false; if (dasDir === 'R') dasDir = null; });
  button('#stack-down', () => { op('D'); held.D = true; softTicks = 0; }, () => { held.D = false; });
  button('#stack-rotate', () => op('C'));
  button('#stack-drop', startOrDrop);

  function stop() {
    cancelAnimationFrame(raf);
    document.removeEventListener('keydown', onKey, true);
    document.removeEventListener('keyup', onKey, true);
    onClose();
  }

  function stepTick(t) {
    if (dasDir && held[dasDir]) { dasTicks++; if (dasTicks >= DAS_DELAY && (dasTicks - DAS_DELAY) % DAS_RATE === 0) op(dasDir); }
    if (held.D) { softTicks++; if (softTicks % SOFT_RATE === 0) op('D'); }
    handle(tickStack(run), t);
  }

  function frame(now) {
    if (!canvas.isConnected || canvas.offsetParent === null) { stop(); return; }
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (phase === 'playing' && !paused) {
      acc += dt;
      let n = 0;
      while (acc >= TICK && n < 6 && phase === 'playing') { acc -= TICK; n++; stepTick(now / 1000); }
      if (n === 6) acc = 0;
    }
    if (phase === 'idle') status.textContent = credits() > 0 ? 'Press Space or tap File to start stacking.' : `Insert ${ARCADE_PLAY_COST} gold for ${ARCADE_ROUNDS_PER_PLAY} rounds, then press Space.`;
    draw(ctx, dpr, { run, phase, paused, best, effects, credits: credits(), lastResult }, now / 1000);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return { stop, op, state: () => ({ run, phase, log }) };
}

// ---------------------------------------------------------------------------
// Drawing
// ---------------------------------------------------------------------------
function draw(ctx, dpr, view, t) {
  const { run, phase, paused, best, effects, credits, lastResult } = view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  desk(ctx, t);
  tray(ctx);
  if (run) {
    for (let y = 0; y < STACK.rows; y++) for (let x = 0; x < STACK.cols; x++) if (run.board[y][x]) cell(ctx, WELL_X + x * CELL, WELL_Y + y * CELL, run.board[y][x]);
    if (run.status === 'running') {
      const gy = ghostY(run);
      ctx.globalAlpha = 0.22;
      for (const [x, y] of PIECES[run.piece.id].rotations[run.piece.rot]) cell(ctx, WELL_X + (run.piece.x + x) * CELL, WELL_Y + (gy + y) * CELL, run.piece.id);
      ctx.globalAlpha = 1;
      for (const [x, y] of PIECES[run.piece.id].rotations[run.piece.rot]) cell(ctx, WELL_X + (run.piece.x + x) * CELL, WELL_Y + (run.piece.y + y) * CELL, run.piece.id);
    }
  }
  // Effects: a FILED stamp sweeping across cleared rows, a level-up banner.
  for (let i = effects.length - 1; i >= 0; i--) {
    const fx = effects[i], age = t - fx.t0;
    if (fx.type === 'clear') {
      if (age > 0.6) { effects.splice(i, 1); continue; }
      const k = Math.min(1, age / 0.45);
      for (const y of fx.rows) {
        ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - k)})`; ctx.fillRect(WELL_X, WELL_Y + y * CELL, STACK.cols * CELL * k, CELL);
        stamp(ctx, WELL_X + 60 + k * 40, WELL_Y + y * CELL + CELL / 2, 1 - Math.max(0, age - 0.3) / 0.3, fx.n >= 4 ? 'FILED ×4' : 'FILED');
      }
    } else if (fx.type === 'level') {
      if (age > 1.4) { effects.splice(i, 1); continue; }
      const a = age < 0.2 ? age / 0.2 : age > 1.1 ? (1.4 - age) / 0.3 : 1;
      ctx.globalAlpha = a; ctx.fillStyle = '#17141cdd'; ctx.fillRect(WELL_X - 10, 170, STACK.cols * CELL + 20, 40);
      ctx.fillStyle = PAL.brassLight; ctx.font = 'bold 13px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('NEW FILING CABINET', WELL_X + 100, 187); ctx.font = '11px Verdana'; ctx.fillStyle = '#e8e4da'; ctx.fillText(`LEVEL ${fx.level}`, WELL_X + 100, 202);
      ctx.textAlign = 'left'; ctx.globalAlpha = 1;
    }
  }
  side(ctx, run, best, credits, t);
  if (phase === 'idle') banner(ctx, 'PAPER STACK', 'Stack the paperwork in the in-tray. Space to start.');
  else if (paused) banner(ctx, 'PAUSED', 'Press P or Space to carry on.');
  else if (phase === 'over') banner(ctx, 'DESK OVERFLOW', lastResult ? `${lastResult.lines} lines filed · ${lastResult.score} points · Space to replay` : `${run?.lines ?? 0} lines filed · Space to replay`);
}

function desk(ctx, t) {
  ctx.fillStyle = PAL.wood; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 1;
  for (let y = 7; y < H; y += 14) { ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(W / 3, y + 3, (2 * W) / 3, y - 3, W, y); ctx.stroke(); }
  // A coffee ring and a pencil, because it is a desk.
  ctx.strokeStyle = 'rgba(70,40,20,0.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(380 + Math.sin(t * 0.1) * 0, 330, 22, 0, Math.PI * 2); ctx.stroke();
  ctx.save(); ctx.translate(540, 350); ctx.rotate(-0.4);
  ctx.fillStyle = '#e0b43a'; ctx.fillRect(-45, -3, 80, 6); ctx.fillStyle = '#f3e3c0'; ctx.fillRect(35, -3, 8, 6); ctx.fillStyle = '#2b2b33'; ctx.fillRect(43, -1, 4, 2);
  ctx.fillStyle = '#d98a8a'; ctx.fillRect(-52, -3, 7, 6); ctx.restore();
}

function tray(ctx) {
  const x = WELL_X, y = WELL_Y, w = STACK.cols * CELL, h = STACK.rows * CELL;
  ctx.fillStyle = shade(PAL.wood, -0.35); ctx.fillRect(x - 10, y - 8, w + 20, h + 18);
  ctx.fillStyle = shade(PAL.wood, -0.2); ctx.fillRect(x - 7, y - 5, w + 14, h + 12);
  ctx.fillStyle = '#2b2520'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let gx = 1; gx < STACK.cols; gx++) ctx.fillRect(x + gx * CELL, y, 1, h);
  for (let gy = 1; gy < STACK.rows; gy++) ctx.fillRect(x, y + gy * CELL, w, 1);
  ctx.fillStyle = PAL.brass; ctx.fillRect(x + w / 2 - 30, y + h + 1, 60, 8);
  ctx.fillStyle = '#2b2b33'; ctx.font = 'bold 6px Verdana'; ctx.textAlign = 'center'; ctx.fillText('IN TRAY', x + w / 2, y + h + 7); ctx.textAlign = 'left';
}

// One cell of paperwork, by piece kind.
function cell(ctx, x, y, id) {
  const piece = PIECES[id], c = piece.color, s = CELL;
  ctx.fillStyle = c; ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
  ctx.fillStyle = shade(c, 0.18); ctx.fillRect(x + 1, y + 1, s - 2, 2);
  ctx.fillStyle = shade(c, -0.3); ctx.fillRect(x + 1, y + s - 3, s - 2, 2); ctx.fillRect(x + s - 3, y + 1, 2, s - 2);
  switch (id) {
    case 1: ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let k = 4; k < s - 3; k += 3) ctx.fillRect(x + 2, y + k, s - 5, 1); break;              // sheets in a ream
    case 2: ctx.fillStyle = PAL.brassLight; ctx.fillRect(x + 3, y + 6, s - 7, 3); ctx.fillStyle = shade(c, -0.25); ctx.fillRect(x + 3, y + 12, s - 7, 1); break; // gilt title band
    case 3: ctx.fillStyle = shade(c, 0.35); ctx.fillRect(x + 3, y + 3, 3, s - 6); ctx.fillStyle = '#d9dde3'; ctx.fillRect(x + 4, y + 6, 1.5, 1.5); ctx.fillRect(x + 4, y + 12, 1.5, 1.5); break; // spine and rings
    case 4: ctx.fillStyle = shade(c, 0.22); ctx.fillRect(x + 3, y + 3, 8, 3); ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x + 3, y + 8, s - 7, 1); break; // folder tab
    case 5: ctx.strokeStyle = '#6a2a1a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, 4, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + s / 2, y + s / 2); ctx.lineTo(x + s - 4, y + s - 4); ctx.stroke(); break; // string and button
    case 6: ctx.fillStyle = '#f1e9d2'; ctx.fillRect(x + 5, y + 6, s - 10, 7); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x + 7, y + 8, s - 14, 1); ctx.fillRect(x + 7, y + 10, s - 15, 1); break; // label
    case 7: ctx.fillStyle = PAL.brassLight; ctx.fillRect(x + 4, y + 5, s - 8, 1); ctx.fillRect(x + 4, y + 8, s - 10, 1); ctx.fillRect(x + 4, y + s - 6, s - 8, 1); break; // gold rules
    default: break;
  }
}

function stamp(ctx, cx, cy, alpha, text) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.2); ctx.globalAlpha = Math.max(0, alpha);
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2; ctx.strokeRect(-34, -9, 68, 18);
  ctx.fillStyle = '#c0392b'; ctx.font = 'bold 12px Georgia'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 1);
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.restore();
}

function side(ctx, run, best, credits, t) {
  const x = WELL_X + STACK.cols * CELL + 30, top = WELL_Y;
  ctx.fillStyle = '#17141cdd'; ctx.fillRect(x - 10, top - 8, 300, 372);
  ctx.strokeStyle = PAL.brass; ctx.lineWidth = 1; ctx.strokeRect(x - 9.5, top - 7.5, 299, 371);
  ctx.fillStyle = PAL.brassLight; ctx.font = 'bold 14px Georgia'; ctx.fillText('PAPER STACK', x, top + 12);
  ctx.fillStyle = '#e8e4da'; ctx.font = '10px Verdana'; ctx.fillText('NEXT', x, top + 34);
  ctx.fillStyle = '#2b2520'; ctx.fillRect(x, top + 40, 60, 160);
  if (run) {
    run.next.slice(0, 3).forEach((id, i) => {
      const piece = PIECES[id], cells = piece.rotations[0];
      const minX = Math.min(...cells.map(([cx]) => cx)), maxX = Math.max(...cells.map(([cx]) => cx));
      const minY = Math.min(...cells.map(([, cy]) => cy)), maxY = Math.max(...cells.map(([, cy]) => cy));
      const ox = x + 30 - ((maxX - minX + 1) * 12) / 2, oy = top + 52 + i * 52 + (2 - (maxY - minY + 1)) * 6;
      for (const [cx, cy] of cells) miniCell(ctx, ox + (cx - minX) * 12, oy + (cy - minY) * 12, id);
    });
  }
  const label = (text, value, y) => {
    ctx.fillStyle = '#9b948a'; ctx.font = '10px Verdana'; ctx.fillText(text, x + 80, y);
    ctx.fillStyle = '#e8e4da'; ctx.font = 'bold 18px Georgia'; ctx.fillText(String(value), x + 80, y + 20);
  };
  label('SCORE', run ? run.score : 0, top + 40);
  label('LINES FILED', run ? run.lines : 0, top + 88);
  label('LEVEL', run ? run.level : 0, top + 136);
  label('BEST', best, top + 184);
  ctx.fillStyle = '#9b948a'; ctx.font = '10px Verdana'; ctx.fillText('CREDITS', x + 80, top + 232);
  ctx.fillStyle = '#e8e4da'; ctx.font = 'bold 18px Georgia'; ctx.fillText(Number.isFinite(credits) ? String(credits) : '∞', x + 80, top + 252);
  // The FILED counter: one stamp per clearing event, as a rubber-stamp tally.
  ctx.fillStyle = '#9b948a'; ctx.font = '10px Verdana'; ctx.fillText('STAMPS', x, top + 232);
  const filed = run ? run.filed : 0;
  for (let i = 0; i < Math.min(filed, 12); i++) {
    ctx.save(); ctx.translate(x + 8 + (i % 4) * 16, top + 250 + Math.floor(i / 4) * 16); ctx.rotate(-0.3 + ((i * 7) % 5) * 0.1);
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 1; ctx.strokeRect(-6, -4, 12, 8); ctx.fillStyle = '#c0392b'; ctx.font = 'bold 5px Georgia'; ctx.textAlign = 'center'; ctx.fillText('FILED', 0, 2); ctx.textAlign = 'left'; ctx.restore();
  }
  if (filed > 12) { ctx.fillStyle = '#c0392b'; ctx.font = 'bold 11px Georgia'; ctx.fillText(`×${filed}`, x + 8, top + 312); }
  ctx.fillStyle = '#9b948a'; ctx.font = '9px Verdana';
  ctx.fillText(`${PAPERSTACK_GOLD_PER_LINE} gold per line filed · ${PAPERSTACK_DAILY_CAP} a day`, x, top + 345);
  ctx.fillStyle = `rgba(233,196,106,${0.5 + Math.sin(t * 3) * 0.2})`; ctx.fillRect(x - 10, top + 356, 300, 2);
}

function miniCell(ctx, x, y, id) {
  const c = PIECES[id].color;
  ctx.fillStyle = c; ctx.fillRect(x + 1, y + 1, 10, 10);
  ctx.fillStyle = shade(c, 0.18); ctx.fillRect(x + 1, y + 1, 10, 1.5);
  ctx.fillStyle = shade(c, -0.3); ctx.fillRect(x + 1, y + 9.5, 10, 1.5);
}

function banner(ctx, title, line) {
  const x = WELL_X - 20, w = STACK.cols * CELL + 40;
  ctx.fillStyle = '#17141cd8'; ctx.fillRect(x, 150, w, 70);
  ctx.strokeStyle = PAL.brass; ctx.lineWidth = 2; ctx.strokeRect(x + 1, 151, w - 2, 68);
  ctx.textAlign = 'center';
  ctx.fillStyle = PAL.brassLight; ctx.font = 'bold 20px Georgia'; ctx.fillText(title, x + w / 2, 180);
  ctx.fillStyle = '#e8e4da'; ctx.font = '10px Verdana'; ctx.fillText(line, x + w / 2, 202);
  ctx.textAlign = 'left';
}
