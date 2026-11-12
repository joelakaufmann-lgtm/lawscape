// Zen garden view: a sand tray drawn on its own canvas inside the panel.
// Rules live in js/zengarden.js; this file only draws and reads the pointer.

import { ZEN, ZEN_PATTERNS, ACROSS, DOWN, FALLING, RISING, newGarden, zenPattern, isStone, rake, directionFromDrag, targetAt, zenScore, zenSettled } from '../zengarden.js';

const CELL = 40;

function grooves(ctx, x, y, direction, color, light) {
  if (!direction) return;
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, CELL, CELL); ctx.clip();
  ctx.translate(x + CELL / 2, y + CELL / 2);
  ctx.rotate({ [ACROSS]: 0, [DOWN]: Math.PI / 2, [FALLING]: Math.PI / 4, [RISING]: -Math.PI / 4 }[direction]);
  for (let offset = -CELL; offset <= CELL; offset += 8) {
    ctx.strokeStyle = color; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-CELL, offset); ctx.lineTo(CELL, offset); ctx.stroke();
    ctx.strokeStyle = light; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-CELL, offset + 2); ctx.lineTo(CELL, offset + 2); ctx.stroke();
  }
  ctx.restore();
}

function drawStone(ctx, cx, cy, seed) {
  ctx.fillStyle = 'rgba(40,32,20,0.3)';
  ctx.beginPath(); ctx.ellipse(cx + 3, cy + 5, 17, 9, 0, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createRadialGradient(cx - 5, cy - 7, 2, cx, cy, 19);
  g.addColorStop(0, '#a9aaa2'); g.addColorStop(0.6, '#6d6f69'); g.addColorStop(1, '#474944');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(cx, cy, 15 + (seed % 3), 12 + (seed % 2) * 2, 0.3 * seed, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(109,140,96,0.5)';
  ctx.beginPath(); ctx.ellipse(cx + 5, cy + 5, 5, 2.5, 0.4, 0, Math.PI * 2); ctx.fill();
}

export function mountZenGarden(body, { onSettled, onRake, onClose }) {
  let garden = newGarden(0);
  let showGuide = true, celebrated = false, last = null, alive = true;
  body.innerHTML = `
    <div class="zen-head"><div><h4 id="zen-name"></h4><p id="zen-hint"></p></div><div class="zen-score"><b id="zen-score">0%</b><span>settled</span></div></div>
    <canvas id="zen-canvas" aria-label="Zen garden sand tray. Drag to rake the sand."></canvas>
    <div class="zen-tools"><button id="zen-smooth" type="button">Smooth the sand</button><button id="zen-next" type="button">Next pattern</button><label><input id="zen-guide" type="checkbox" checked> Show the pattern</label><button id="zen-done" type="button">Step away</button></div>
    <p class="zen-note" id="zen-note" role="status" aria-live="polite">Drag across the sand. The grooves follow the direction you rake.</p>`;
  const canvas = body.querySelector('#zen-canvas');
  const ctx = canvas.getContext('2d');
  const width = ZEN.cols * CELL, height = ZEN.rows * CELL, frame = 16;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = (width + frame * 2) * dpr; canvas.height = (height + frame * 2) * dpr;
  canvas.style.aspectRatio = `${width + frame * 2} / ${height + frame * 2}`;

  function refresh() {
    const pattern = zenPattern(garden), score = zenScore(garden);
    body.querySelector('#zen-name').textContent = pattern.name;
    body.querySelector('#zen-hint').textContent = pattern.hint;
    body.querySelector('#zen-score').textContent = `${Math.round(score * 100)}%`;
    if (zenSettled(garden) && !celebrated) {
      celebrated = true;
      onSettled(pattern, (message) => { if (alive) body.querySelector('#zen-note').textContent = message; });
    }
    draw();
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Dark wooden tray.
    const wood = ctx.createLinearGradient(0, 0, 0, height + frame * 2);
    wood.addColorStop(0, '#5b3f2a'); wood.addColorStop(1, '#3a2617');
    ctx.fillStyle = wood; ctx.beginPath(); ctx.roundRect(0, 0, width + frame * 2, height + frame * 2, 10); ctx.fill();
    ctx.translate(frame, frame);
    const sand = ctx.createLinearGradient(0, 0, width, height);
    sand.addColorStop(0, '#efe3c4'); sand.addColorStop(1, '#dccba3');
    ctx.fillStyle = sand; ctx.fillRect(0, 0, width, height);
    // Fine grain.
    for (let i = 0; i < 900; i++) {
      ctx.fillStyle = i % 2 ? 'rgba(120,96,60,0.10)' : 'rgba(255,255,255,0.18)';
      ctx.fillRect((i * 97) % width, (i * 53 + (i % 7) * 31) % height, 1.2, 1.2);
    }
    for (let y = 0; y < garden.rows; y++) {
      for (let x = 0; x < garden.cols; x++) {
        if (isStone(garden, x, y)) continue;
        const have = garden.cells[y * garden.cols + x], want = targetAt(garden, x, y);
        if (showGuide && have !== want) grooves(ctx, x * CELL, y * CELL, want, 'rgba(63,93,75,0.07)', 'rgba(63,93,75,0)');
        grooves(ctx, x * CELL, y * CELL, have, 'rgba(112,86,48,0.8)', 'rgba(255,250,232,0.85)');
      }
    }
    garden.stones.forEach((stone, i) => drawStone(ctx, stone.x * CELL + CELL / 2, stone.y * CELL + CELL / 2, i + 1));
    // Inner shadow of the tray rim.
    const rim = ctx.createLinearGradient(0, 0, 0, 14);
    rim.addColorStop(0, 'rgba(30,18,8,0.35)'); rim.addColorStop(1, 'rgba(30,18,8,0)');
    ctx.fillStyle = rim; ctx.fillRect(0, 0, width, 14);
  }

  const cellAt = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = (width + frame * 2) / rect.width;
    const px = (event.clientX - rect.left) * scale - frame, py = (event.clientY - rect.top) * scale - frame;
    return { px, py, x: Math.floor(px / CELL), y: Math.floor(py / CELL) };
  };
  canvas.addEventListener('pointerdown', (event) => { canvas.setPointerCapture(event.pointerId); last = cellAt(event); event.preventDefault(); });
  canvas.addEventListener('pointermove', (event) => {
    if (!last) return;
    const here = cellAt(event);
    const dx = here.px - last.px, dy = here.py - last.py;
    if (Math.hypot(dx, dy) < 10) return;
    const direction = directionFromDrag(dx, dy);
    // Comb every cell under the stroke, not just where the pointer was sampled.
    let changed = false;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (CELL / 3)));
    for (let i = 0; i <= steps; i++) {
      const px = last.px + dx * i / steps, py = last.py + dy * i / steps;
      changed = rake(garden, Math.floor(px / CELL), Math.floor(py / CELL), direction) || changed;
    }
    last = here;
    if (changed) { onRake?.(); refresh(); }
  });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { last = null; });

  const restart = (index) => { garden = newGarden(index); celebrated = false; body.querySelector('#zen-note').textContent = 'Fresh sand. Take your time.'; refresh(); };
  body.querySelector('#zen-smooth').addEventListener('click', () => restart(garden.patternIndex));
  body.querySelector('#zen-next').addEventListener('click', () => restart((garden.patternIndex + 1) % ZEN_PATTERNS.length));
  body.querySelector('#zen-guide').addEventListener('change', (event) => { showGuide = event.target.checked; draw(); });
  body.querySelector('#zen-done').addEventListener('click', () => { alive = false; onClose(); });
  refresh();
}
