import { WorldRenderer } from '../engine/renderer.js';
import { prepareTextures } from '../engine/habitat.js';
import { Actor } from '../entities/actor.js';
import { GALLERY_SEATS } from '../data/gallery.js';
import { chairRow } from '../data/mars-court.js';
import { followRoute } from './argument-gallery.js';
import { ZONES } from './zones.js';

const approach = [[12, 9], [12, 5.62]];
const mint = '#88ffda', gold = '#ffda87';

function label(ctx, point, text, { below, justice, speaking, edgeY = point.y, maxWidth = Infinity } = {}) {
  const { clientWidth: w, clientHeight: h } = ctx.canvas;
  const height = w < 520 ? 17 : 22;
  const width = Math.min(w - 8, maxWidth, Math.ceil(ctx.measureText(text).width) + (speaking ? 38 : 18));
  // Run the questioner's tag up the slope of the bench so it can't cover
  // the faces to the left, even when the right wall forces a long tag back.
  const color = justice ? mint : gold;
  const x = Math.max(4, Math.min(w - width - 4, point.x - (justice ? 12 : width / 2)));
  const rise = justice ? Math.max(0, point.x - 12 - x) * .6 : 0;
  const y = Math.max(4, Math.min(h - height - 4, below ? edgeY + 7 : edgeY - 7 - height - rise));
  const edge = below ? y : y + height;
  ctx.save();
  ctx.fillStyle = '#091d29';
  ctx.strokeStyle = ctx.shadowColor = color;
  ctx.shadowBlur = justice ? 6 : 0;
  ctx.beginPath();
  ctx.moveTo(point.x, edge);
  ctx.lineTo(point.x, point.y);
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 5);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.beginPath();
  const base = point.y + (below ? 6 : -6);
  ctx.moveTo(point.x - 4, base);
  ctx.lineTo(point.x + 4, base);
  ctx.lineTo(point.x, point.y);
  ctx.fill();
  const middle = y + height / 2;
  if (speaking) [4, 9, 13, 7, 4].forEach((size, i) => ctx.fillRect(x + 9 + 3*i, middle - size/2, 2, size));
  ctx.fillText(text, x + 9 + (speaking ? 20 : 0), middle, width - (speaking ? 38 : 18));
  ctx.restore();
}

function firstName(name, limit = 12) {
  const chars = Array.from(name.trim().split(/\s+/)[0]);
  return chars.length <= limit ? chars.join('') : chars.slice(0, limit - 1).join('') + '…';
}

// At the wide angle a single name can span several people. Label each
// occupied pew in seating order and point out the viewer's own seat.
function galleryNames(view, guests, me) {
  for (const row of [17, 19]) {
    const group = guests.filter(g => g.actor.y === row).sort((a,b) => a.actor.x - b.actor.x);
    if (!group.length) continue;
    const below = row === 19;
    const end = below ? group.at(-1) : group[0];
    const own = group.find(g => g.pid === me) || end;
    const p = view.worldToScreen(own.actor.x, row);
    p.y += (below ? 6 : 14 - own.actor.height) * view.viewScale;
    const edgeY = view.worldToScreen(end.actor.x, row).y + (below ? 6 : 14 - end.actor.height) * view.viewScale;
    // Reserve the middle aisle for counsel's tag on narrow phones.
    const maxWidth = view.canvas.clientWidth * (below ? .9 : group.length >= 4 ? .54 : .45);
    let limit = 12, line;
    do {
      line = group.map(g => g.pid === me ? 'You' : firstName(g.name, limit)).join(' · ');
    } while (view.ctx.measureText(line).width + 18 > maxWidth * 1.25 && --limit >= 3);
    label(view.ctx, p, line, { below, edgeY, maxWidth });
  }
}

// A private copy of the stage keeps recess, session seating and movement in
// the player's normal world independent from the rehearsal.
export function mootStage(canvas) {
  const frame = {}, view = new WorldRenderer(canvas, frame);
  const { ctx } = view;
  const court = ZONES.courtroom;
  const room = { ...court, props: court.props.map(prop =>
    prop.type === 'scotusbench' ? { ...prop } : prop.type === 'lectern' ? { ...prop, hearing: true } : prop) };
  const bench = room.props.find(prop => prop.type === 'scotusbench');
  const members = bench.seats.map(({ look }, i) => {
    const actor = new Actor(bench.x + i, bench.y + chairRow(i), look);
    actor.activity = 'sitting';
    return { actor, place: 'seat' };
  });
  bench.getCourt = () => ({ phase: 'session', members });
  const staff = room.npcs.map(def => ({ def, actor: new Actor(def.x, def.y,
    typeof def.look === 'function' ? def.look() : def.look) }));
  const advocate = new Actor(...approach[1]);
  let started, previous, arrived = false, stopped = false;
  prepareTextures(['room-courtroom', 'pillar', 'walnutdesk']).then(() => { previous = undefined; });

  function render(now, { counsel, watchers = [], me, jid, panel, view: mode = 'lectern', speaking, walkIn }) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (stopped || !w || !h || !counsel) return;
    started ??= walkIn ? now : -Infinity;
    if (view.reducedMotion?.matches) started = -Infinity;
    const elapsed = (now - started) / 1000;
    if (!arrived) arrived = followRoute(advocate, approach, elapsed, 3.4);
    // Once everyone is in position, repaint only on session or viewport changes.
    const key = arrived && JSON.stringify([w, h, window.devicePixelRatio, mode, counsel, watchers, me, panel, jid, speaking]);
    if (key && previous === key) return;
    previous = key;
    advocate.look = counsel.look || {};
    advocate.activity = 'arguing';

    bench.seats.forEach(({ justiceId }, i) => {
      members[i].place = !panel || panel.includes(justiceId) ? 'seat' : 'empty';
    });
    const seat = bench.seats.findIndex((j, i) => j.justiceId === jid && members[i].place === 'seat');
    const guests = [];
    for (const person of watchers) {
      const place = GALLERY_SEATS[person.seat];
      if (!place) continue;
      const actor = new Actor(place.x, place.y, person.look || {});
      actor.activity = 'sitting';
      guests.push({ actor, name: person.name || 'Guest', pid: person.pid });
    }
    const remaining = advocate.y - approach[1][1];
    const small = w < 520;
    // Keep space above the highest chair and below the speaker's feet for
    // fixed-size, readable labels regardless of the world scale.
    const safe = Math.max(.5, 1 - (small ? 56 : 70) / h);
    Object.assign(frame, mode === 'gallery' ? { x: 50, y: 254, width: 1060, height: Math.max(553, 436/safe) }
      : mode === 'bench' ? { x: 354, y: 143, width: 364, height: Math.max(268, 215/safe) }
      : { x: 295 - 16 * remaining, y: 164 + 8 * remaining, width: 490, height: Math.max(326, (254 + 16*remaining)/safe) });
    view.render(room, advocate, staff, null, arrived ? 0 : elapsed, guests);

    ctx.save();
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.font = 'bold ' + (small ? 10 : 13) + 'px Arial';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    if (mode !== 'bench') {
      const p = view.worldToScreen(advocate.x, advocate.y);
      p.y += 8 * view.viewScale;
      const name = me === counsel.pid ? 'You' : small ? firstName(counsel.name) : counsel.name;
      label(ctx, p, name + ' · Counsel', { below: true });
    }
    if (seat >= 0) {
      const p = view.worldToScreen(bench.x + seat, bench.y + chairRow(seat));
      p.y -= 105 * view.viewScale;
      label(ctx, p, small ? bench.seats[seat].surname : bench.seats[seat].name, { justice: true, speaking });
    }
    if (mode === 'gallery') galleryNames(view, guests, me);
    ctx.restore();
    canvas.dataset.lectern = arrived ? counsel.pid : '';
    canvas.dataset.speaker = seat < 0 ? '' : jid;
    canvas.dataset.view = mode;
  }

  return { render, stop() { stopped = true; } };
}
