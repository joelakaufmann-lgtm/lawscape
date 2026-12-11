// ---------------------------------------------------------------- scenes
const S = { title: 0, avenue: 3.2, cross: 6.0, light: 8.4, music: 11.4, linda: 13.8, jim: 16.0, floor: 17.8, tudor: 21.2, holmes: 24.4, end: 27.2 };
const lerp = (a, b, k) => a + (b - a) * k;

// Left-hand title block over a world shot.
function shade(left = 820) {
  rect(0, 0, W, H, grad(0, 0, 0, H, [[0, 'rgba(5,8,14,.4)'], [.3, 'rgba(5,8,14,0)'], [.8, 'rgba(5,8,14,0)'], [1, 'rgba(5,8,14,.5)']]));
  rect(0, 0, left, H, grad(0, 0, left, 0, [[0, 'rgba(8,12,22,.92)'], [.55, 'rgba(8,12,22,.6)'], [1, 'rgba(8,12,22,0)']]));
  scanlines(.035);
}
function head(u, kicker, title, lines = [], { cell = 9, note = null } = {}) {
  const a = ease((u - .15) / .5); const rows = title.split('\n'), rh = cell * 9.4;
  ctx.save(); ctx.globalAlpha = a; ctx.translate((1 - a) * -40, 0);
  rect(72, 90, 12, 34 + rows.length * rh, C.gold); pix(kicker, 108, 96, 4, C.gold, { shadow: null });
  rows.forEach((row, i) => pix(row, 108, 132 + i * rh, cell, C.cream)); ctx.restore();
  const y0 = 132 + rows.length * rh + 44;
  lines.forEach((line, i) => { const b = ease((u - .6 - i * .25) / .4); if (b > 0) { ctx.save(); ctx.globalAlpha = b; txt(line, 108, y0 + i * 40, 29, '#e3e7ee'); ctx.restore(); } });
  if (note) { const b = ease((u - 1.2) / .4); ctx.save(); ctx.globalAlpha = b; txt(note, 108, y0 + lines.length * 40 + 8, 22, C.muted, { style: 'italic' }); ctx.restore(); }
}
// A "NEW" stamp that pops beside the chip.
function stamp(label, u, x = 1848, y = 96) {
  const k = bounce(clamp((u - .3) / .5)); if (u < .3) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-.06); ctx.scale(k, k);
  const w = pixWidth(label, 5) + 40; rect(-w, -8, w, 56, C.gold); pix(label, -w + 20, 4, 5, C.ink, { shadow: null }); ctx.restore();
}

// Juris Avenue: one shared deterministic simulation of the traffic and the attorney who crosses.
function streetSim(T) {
  const zone = ZONES.street, traffic = createTraffic(zone, 0), hero = new Actor(21.5, 2, playerLook, { speed: 3 });
  let phase = 0; const steps = Math.max(0, Math.floor(T * FPS));
  for (let i = 0; i < steps; i++) {
    const tt = i / FPS, present = tt >= S.cross;
    if (present) {
      if (phase === 0 && tt >= S.cross + .45) { hero.setPath([{ x: 21.5, y: 3 }]); phase = 1; }
      if (phase === 1 && tt >= S.cross + 1.25) { hero.setPath([{ x: 21.5, y: 7 }, { x: 22, y: 9 }]); phase = 2; }
      hero.update(1 / FPS);
    }
    traffic.update(1 / FPS, present ? (x, y) => hero.tileX === x && hero.tileY === y : null);
  }
  return { traffic, hero };
}

function logo(y, cell = 22) {
  pix('§', 960, y - 104, 10, C.gold, { align: 'center', glow: 'rgba(217,183,106,.8)' });
  pix('LAWSCAPE', 960, y, cell, C.cream, { align: 'center', glow: 'rgba(217,183,106,.35)' });
}

function sceneTitle(t) {
  const u = t - S.title, sim = streetSim(t);
  renderWorld('street', t, { cam: { x: lerp(9, 12, u / 3.6), y: 3 }, zoom: 1.15, extras: sim.traffic.drawables() });
  rect(0, 0, W, H, `rgba(7,11,20,${.5 - .12 * ease(u / 2.5)})`); vignette(.55); sparkles(t, .9);
  const drop = bounce(clamp(u / .9));
  ctx.save(); ctx.translate(0, -160 + drop * 160); logo(330); ctx.restore();
  const a2 = ease((u - .9) / .5); ctx.save(); ctx.globalAlpha = a2;
  const bw = pixWidth('VERSION 0.10', 9) + 64; rect(960 - bw / 2, 528, bw, 96, C.gold); pix('VERSION 0.10', 960, 545, 9, C.ink, { align: 'center', shadow: null });
  txt('The biggest update yet.', 960, 706, 50, '#f1ecdf', { align: 'center', style: 'italic' });
  ctx.restore();
  const a3 = ease((u - 1.5) / .5); ctx.save(); ctx.globalAlpha = a3;
  pix('A NEW CITY · NEW LIGHT · A LIVE SCORE · AN ONLINE FIRM', 960, 770, 5, C.gold, { align: 'center' }); ctx.restore();
  chip('A LEGALQUANTS EXPERIMENT', 'FREE BROWSER RPG · LEGAL ETHICS', a2);
  if (u < .35) rect(0, 0, W, H, `rgba(0,0,0,${1 - u / .35})`);
}

function sceneAvenue(t) {
  const u = t - S.avenue, sim = streetSim(t);
  const k = easeInOut(u / 3.0);
  const map = renderWorld('street', t, { cam: { x: lerp(8.5, 24, k), y: 3.4 }, zoom: 1.12, extras: sim.traffic.drawables(), shift: 280 });
  shade(700);
  head(u, 'REBUILT FROM THE KERB UP', 'JURIS AVENUE', ['Landmark buildings under a dusk skyline.']);
  [[5, 'The firm · glass tower', -235, .5], [13, 'The Tudor · 1887 apartments', -215, .9], [21.5, 'Beaux-Arts courthouse', -260, 1.3], [29.5, 'The Sidebar tavern', -150, 1.7]]
    .forEach(([gx, label, dy, at]) => { const p = map(gx, 0, dy); callout(p, label, ease((u - at) / .35) * clamp((p.x - 620) / 120) * clamp((1900 - p.x) / 200), 1); });
  stamp('NEW CITY', u);
  chip('JURIS AVENUE', 'TOWER · TUDOR · COURTHOUSE · TAVERN · PARK', ease(u / .35));
}

function sceneCross(t) {
  const u = t - S.cross, sim = streetSim(t);
  const map = renderWorld('street', t, { cam: { x: 21.5, y: lerp(3.6, 5.6, easeInOut((u - .9) / 1.8)) }, zoom: 1.9, hero: sim.hero, extras: sim.traffic.drawables(), shift: 150 });
  shade(700);
  head(u, 'JURIS AVENUE', 'THE STREET\nIS ALIVE', ['Driverless cabs stop at the crosswalk.', 'A park to walk through across the road.']);
  callout(map(18.4, 4.5, -60), 'Robocabs wait for you', ease((u - 1.3) / .35), -1);
  callout(map(26, 8.6, -40), 'A park across the road', ease((u - 1.7) / .35), 1);
  chip('JURIS AVENUE', 'DRIVERLESS TRAFFIC · CROSSWALK · PARK', ease(u / .35));
}

function sceneLight(t) {
  const u = t - S.light;
  const hero = walker({ x: 6, y: 10 }, [{ x: 6, y: 6 }, { x: 8, y: 5 }], 1.7, u);
  const zoom = lerp(.78, 2.0, easeInOut((u - .5) / 2.2));
  renderWorld('office', t, { cam: { x: hero.x, y: hero.y - 1 }, zoom, hero, shift: 230 });
  shade(760);
  head(u, 'THE WORLD, RELIT', 'REAL LIGHT.\nREAL ZOOM.', ['Gradients, soft shadows and warm pools of light.', 'Scroll or pinch from 60% to 200%.']);
  // Zoom readout modelled on the in-game control.
  const a = ease((u - .4) / .4); ctx.save(); ctx.globalAlpha = a;
  const bx = 1500, by = 930; rect(bx, by, 340, 74, 'rgba(8,12,22,.92)'); ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.strokeRect(bx, by, 340, 74);
  pix('ZOOM', bx + 24, by + 24, 4, C.gold, { shadow: null }); pix(`${Math.round(zoom * 100)}%`, bx + 316, by + 18, 6, C.cream, { align: 'right' });
  rect(bx + 24, by + 58, 292, 4, 'rgba(255,255,255,.15)'); rect(bx + 24, by + 58, 292 * clamp((zoom - .6) / 1.4), 4, C.gold);
  ctx.restore();
  chip('HARDSELL & FIRESTONE', 'THE MAIN OFFICE · SAME ROOM, NEW LIGHT', ease(u / .35));
}

const THEMES = ['OFFICE', 'PARTNERS', 'ASSOCIATES', 'AVENUE', 'COURTROOM', 'THE SIDEBAR', 'HOME'];
function sceneMusic(t) {
  const u = t - S.music; backdrop(t, 1); sparkles(t, .5, 28);
  headline(96, 250, 'MUSIC AND SOUND', 'AN ORIGINAL\nSCORE', [], ease(u / .5), { titleCell: 11 });
  bullets(100, 520, ['Synthesized live in your browser. No audio files.', 'Seven themes that crossfade as you move.', 'You are hearing it right now.'], ease((u - .4) / 1.2));
  const slide = ease(u / .55);
  windowShot(pics.settings, { x: 980 + (1 - slide) * 160, y: 170, w: 860, h: 360 }, { a: slide });
  // Theme chips and a level meter.
  const a = ease((u - .5) / .5); ctx.save(); ctx.globalAlpha = a;
  let cx = 980, cy = 572; const now = Math.floor(u / .32) % THEMES.length;
  THEMES.forEach((s, i) => { const w = pixWidth(s, 4) + 30; if (cx + w > 1840) { cx = 980; cy += 54; } const on = i === 1;
    rect(cx, cy, w, 42, on ? C.gold : 'rgba(217,183,106,.12)'); ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.strokeRect(cx, cy, w, 42); pix(s, cx + 15, cy + 14, 4, on ? C.ink : C.cream, { shadow: null }); cx += w + 12; });
  const beat = 60 / 72;
  for (let i = 0; i < 43; i++) { const v = .18 + .82 * Math.abs(Math.sin(i * .7 + u * 5.1) * Math.cos(i * .23 - u * 3.3)) * (.6 + .4 * Math.pow(1 - ((u / beat * 2) % 1), 2)); const h = v * 230;
    rect(980 + i * 20, 960 - h, 14, h, grad(0, 960 - h, 0, 960, [[0, C.gold], [1, 'rgba(217,183,106,.25)']])); }
  ctx.restore();
  stamp('NEW SCORE', u);
  chip('SETTINGS · MUSIC, EFFECTS, ZOOM', 'NOW PLAYING · THE PARTNERS’ THEME', 1);
}

function sceneLinda(t) {
  const u = t - S.linda;
  const npcs = zoneNpcs('linda_office'); const linda = npcs[0].actor; linda.x = 7; linda.y = 5; linda.activity = 'treadmill'; linda.facing = 1;
  const hero = walker({ x: 4, y: 6 }, [{ x: 2, y: 5 }, { x: 2, y: 4 }], 2.2, u); if (!hero.walking) hero.facing = -1;
  const map = renderWorld('linda_office', t, { cam: { x: 4, y: 3.6 }, zoom: 2.05, hero, shift: -40 });
  shade(700);
  head(u, 'LINDA FIRESTONE’S OFFICE', 'RAKE THE\nZEN GARDEN', ['A new mini-game. Settle the sand: +3 Ethics.']);
  callout(map(7, 5, -100), 'Linda, on her walking treadmill', ease((u - .9) / .35), -1);
  const im = u < 1.25 ? pics['zen-0'] : u < 1.9 ? pics['zen-1'] : pics['zen-2'];
  const slide = ease((u - .5) / .5);
  windowShot(im, { x: 1310 + (1 - slide) * 160, y: 400, w: 540, h: 500 }, { a: slide });
  stamp('MINI-GAME', u);
  chip('LINDA’S ZEN GARDEN', u < 1.9 ? 'STILL WATER · COMB EVERY ROW' : 'SETTLED · +3 ETHICS', ease(u / .35));
}

function sceneJim(t) {
  const u = t - S.jim;
  const hero = walker({ x: 4, y: 6 }, [{ x: 2, y: 5 }, { x: 2, y: 4 }], 2.6, u); if (!hero.walking) hero.facing = -1;
  const map = renderWorld('corner_office', t, { cam: { x: 3.4, y: 3.6 }, zoom: 2.05, hero, shift: 120 });
  shade(700);
  head(u, 'JIM HARDSELL’S OFFICE', 'DO NOT OPEN', ['A file you are screened from.']);
  callout(map(1, 3, -120), 'Ethical wall', ease((u - .7) / .3), 1);
  const k = bounce(clamp((u - .8) / .5));
  if (u > .8) { ctx.save(); ctx.translate(0, (1 - k) * 60); windowShot(pics.conflict, { x: 760, y: 700, w: 1040, h: 230 }); ctx.restore(); }
  const b = ease((u - 1.3) / .3); ctx.save(); ctx.globalAlpha = b; pix('LOOK ANYWAY AND YOU ARE DISBARRED', 108, 330, 4, C.red, { shadow: null }); ctx.restore();
  chip('THE CONFLICTED FILE CABINET', 'TEMPTATION, WITH CONSEQUENCES', ease(u / .35));
}

// Associates' Floor: four attorneys, named desks, live chat.
const FLOOR = ZONES.associates;
for (const [deskId, label, who] of [['B2', 'Appeals Corner', 'Alex Barrister'], ['B3', 'Privilege Desk', 'Priya Advocate'], ['A2', 'Conflicts Check', 'Sam Solicitor']]) { const d = FLOOR.props.find((p) => p.deskId === deskId); d.deskLabel = label; d.occupant = who; }
FLOOR.props.find((p) => p.type === 'scoreboard').entries = [{ name: 'Morgan Q.C.', billableMs: 212 * 60000 }, { name: 'Priya Advocate', billableMs: 187 * 60000 }, { name: 'Sam Solicitor', billableMs: 154 * 60000 }];
function sceneFloor(t) {
  const u = t - S.floor;
  const hero = seated(6, 7, playerLook);
  const priya = seated(10, 7, LOOKS.priya), sam = seated(6, 2, LOOKS.sam);
  const morgan = walker({ x: 9, y: 11 }, [{ x: 15, y: 11 }, { x: 15, y: 9 }, { x: 16, y: 6 }], 2.8, u, LOOKS.morgan);
  const remotes = [{ pid: 'p', actor: priya, name: 'Priya Advocate', label: 'At an open desk' }, { pid: 's', actor: sam, name: 'Sam Solicitor', label: 'At an open desk' }, { pid: 'm', actor: morgan, name: 'Morgan Q.C.', label: 'Exploring Associates’ Floor' }];
  const bubbles = [];
  if (u > .8 && u < 2.15) bubbles.push({ x: priya.x, y: priya.y, text: 'Anyone seen the Hardsell memo?', lift: 128 });
  if (u > 1.5 && u < 3.5) bubbles.push({ x: sam.x, y: sam.y, text: 'Check the conflict wall first.', lift: 128 });
  if (u > 2.3) bubbles.push({ x: hero.x, y: hero.y, text: 'On it. Sidebar after?', lift: 96 });
  const map = renderWorld('associates', t, { cam: { x: 8.6, y: lerp(5.6, 5.0, ease(u / 3.6)) }, zoom: lerp(1.42, 1.56, ease(u / 3.6)), hero, remotes, bubbles, shift: 190 });
  shade(700);
  head(u, 'THE ONLINE FIRM · INVITE ONLY', 'WORK\nTOGETHER', ['Room chat. Named desks.', 'A shared billable-hours board.']);
  callout(map(13, 1, -110), 'Firm board', ease((u - 1.2) / .35), 1);
  const slide = ease((u - .6) / .5);
  windowShot(pics.chat, { x: 72, y: 600 + (1 - slide) * 60, w: 560, h: 250 }, { a: slide });
  stamp('MULTIPLAYER', u);
  chip('THE ASSOCIATES’ FLOOR', 'CHAT IS NEVER STORED · 200 CHARACTERS A LINE', ease(u / .35));
}

// The Tudor: the hallway and a doorbell, then the visit.
{ const doors = ZONES.hallway.props.filter((p) => p.type === 'aptdoor'); doors[0].plate = '1A|Alex Barrister'; doors[1].plate = '1B|Priya Advocate'; }
function sceneTudor(t) {
  const u = t - S.tudor, CUT = 2.15;
  if (u < CUT) {
    const hero = walker({ x: 5, y: 2 }, [{ x: 8, y: 2 }, { x: 8, y: 1 }], 3, u - .2);
    const map = renderWorld('hallway', t, { cam: { x: 5.5, y: 1.6 }, zoom: 2.1, hero, shift: 210 });
    shade(700);
    if (u > 1.45) { const ring = (u - 1.45) % .5; const p = map(8, 0, -62); ctx.save(); ctx.strokeStyle = C.gold; ctx.lineWidth = 5; ctx.globalAlpha = 1 - ring / .5; ctx.beginPath(); ctx.arc(p.x, p.y, 20 + ring * 150, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    callout(map(2, 0, -120), '1A · yours', ease((u - .7) / .3), -1);
    callout(map(8, 0, -125), '1B · ring the bell', ease((u - 1.1) / .3), 1);
  } else {
    setHomeView({ upgrades: HOME, pet: null });
    const host = walker({ x: 6, y: 4 }, [{ x: 5, y: 6 }], 1.6, u - CUT, LOOKS.priya);
    const hero = walker({ x: 4, y: 8 }, [{ x: 4, y: 6 }], 2.4, u - CUT);
    const bubbles = u > CUT + .45 ? [{ x: host.x, y: host.y, text: 'Come in! Mind the case files.', lift: 128 }] : [];
    renderWorld('apartment', t, { cam: { x: 4.4, y: 4.2 }, zoom: 1.95, hero, remotes: [{ pid: 'p', actor: host, name: 'Priya Advocate', label: 'At home' }], bubbles, shift: 230 });
    setHomeView(null);
    shade(700);
    const k = bounce(clamp((u - CUT) / .45)); ctx.save(); ctx.translate(0, (1 - k) * -50); ctx.globalAlpha = clamp(1.6 - (u - CUT) * 1.1);
    windowShot(pics.doorbell, { x: 1010, y: 190, w: 780, h: 150 }); ctx.restore();
    if (u - CUT < .14) rect(0, 0, W, H, `rgba(244,234,216,${.75 * (1 - (u - CUT) / .14)})`);
  }
  head(u, 'THE TUDOR · TEN APARTMENTS', 'RING A\nNEIGHBOUR', ['A lobby, a lift and your own front door.', 'Visits by doorbell. The tenant decides.']);
  stamp('NEW HOME', u);
  chip(u < CUT ? 'THE TUDOR · FLOOR 1' : 'PRIYA ADVOCATE’S APARTMENT · 1B', u < CUT ? 'TWO APARTMENTS TO A FLOOR' : 'SEE THEIR FURNITURE. SHOWN OUT WHEN THEY LEAVE.', ease(u / .35));
}

const CHAMBERS = { x: 40, y: 645, w: 1400, h: 222 };
function sceneHolmes(t) {
  const u = t - S.holmes;
  ZONES.courtroom.props.find((p) => p.type === 'judgebench').awake = true;
  const hero = walker({ x: 6, y: 9 }, [{ x: 6, y: 4 }], 2.6, u);
  const map = renderWorld('courtroom', t, { cam: { x: 5.6, y: 3.6 }, zoom: 1.75, hero, shift: -70 });
  shade(720);
  head(u, 'THE ONLINE FIRM · AI JUDGE', 'JUSTICE HOLMES\nIS AWAKE', ['Put a question to the bench.', 'The ruling arrives by BarMail.'], { cell: 8 });
  callout(map(6.4, 1, -150), 'Court in session', ease((u - .8) / .3), -1);
  const slide = ease((u - .5) / .5);
  if (u < 1.95) windowShot(pics['holmes-ask'], { x: 1220 + (1 - slide) * 160, y: 490, w: 640, h: 420 }, { a: slide, crop: { x: 0, y: 0, w: 1800, h: 1180 } });
  else { const k = ease((u - 1.95) / .4); windowShot(pics['inbox-chambers'], { x: 930, y: 640 + (1 - k) * 40, w: 930, h: 170 }, { a: k, crop: CHAMBERS });
    ctx.save(); ctx.globalAlpha = k; rect(930, 588, 590, 46, 'rgba(8,12,22,.94)'); rect(930, 588, 6, 46, C.gold); pix('YOU HAVE MAIL FROM CHAMBERS', 954, 598, 4, C.gold, { shadow: null }); ctx.restore(); }
  stamp('AI JUDGE', u);
  chip('THE COURTROOM', 'HOLMES-INSPIRED ANALYSIS BY CLAUDE OPUS 5.5 · NOT LEGAL ADVICE', ease(u / .35));
}

function sceneEnd(t) {
  const u = t - S.end, sim = streetSim(t);
  renderWorld('street', t, { cam: { x: lerp(20, 23, u / 3.2), y: 4.5 }, zoom: 1.2, extras: sim.traffic.drawables() });
  rect(0, 0, W, H, 'rgba(7,11,20,.66)'); vignette(.6); sparkles(t, 1, 60);
  const k = bounce(clamp(u / .8));
  ctx.save(); ctx.translate(0, (1 - k) * -120); logo(290); ctx.restore();
  const a = ease((u - .5) / .5); ctx.save(); ctx.globalAlpha = a;
  const bw = pixWidth('VERSION 0.10', 7) + 56; rect(960 - bw / 2, 478, bw, 78, C.gold); pix('VERSION 0.10', 960, 493, 7, C.ink, { align: 'center', shadow: null });
  txt('A new way to learn legal ethics.', 960, 640, 44, '#e7e2d4', { align: 'center', style: 'italic' });
  pix('NEW CITY · NEW LIGHT · LIVE SCORE · ONLINE FIRM · AI JUDGE', 960, 690, 4, C.gold, { align: 'center', shadow: null });
  txt('joelakaufmann-lgtm.github.io/lawscape', 960, 820, 38, '#f1ecdf', { align: 'center', weight: 700 });
  pix('FREE · IN YOUR BROWSER · NO INSTALL', 960, 856, 4, C.muted, { align: 'center', shadow: null });
  ctx.restore();
  const b = ease((u - 1.1) / .5); ctx.save(); ctx.globalAlpha = b;
  txt('A LegalQuants experiment · Fictional educational game · Not legal advice · Online firm is invite-only', 960, 1010, 22, '#8b93a0', { align: 'center' });
  ctx.restore();
  frameTag(realT);
  if (realT > DUR - .45) rect(0, 0, W, H, `rgba(0,0,0,${clamp((realT - (DUR - .45)) / .45)})`);
}

// ---------------------------------------------------------------- transitions
const SCENES = [[S.title, sceneTitle, 'diamond'], [S.avenue, sceneAvenue, 'cut'], [S.cross, sceneCross, 'wipe'], [S.light, sceneLight, 'diamond'], [S.music, sceneMusic, 'wipe'], [S.linda, sceneLinda, 'wipe'], [S.jim, sceneJim, 'diamond'], [S.floor, sceneFloor, 'wipe'], [S.tudor, sceneTudor, 'diamond'], [S.holmes, sceneHolmes, 'wipe'], [S.end, sceneEnd, null]];
const TRANS = .4;
const off = document.createElement('canvas'); off.width = W; off.height = H; const offCtx = off.getContext('2d', { alpha: false });
function sceneAt(t) { let i = 0; for (let k = 0; k < SCENES.length; k++) if (t >= SCENES[k][0]) i = k; return i; }
// Scenes after the first run TRANS seconds early so their entrances are already in motion when revealed.
let realT = 0;
function drawScene(i, t) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; SCENES[i][1](i === 0 ? t : t + TRANS); if (i < SCENES.length - 1) frameTag(realT); }
function composite(kind, progress) {
  ctx.save();
  if (kind === 'diamond') { const r = ease(progress) * 1500; const path = () => { ctx.beginPath(); ctx.moveTo(960, 540 - r); ctx.lineTo(960 + r * 1.9, 540); ctx.lineTo(960, 540 + r); ctx.lineTo(960 - r * 1.9, 540); ctx.closePath(); };
    path(); ctx.clip(); ctx.drawImage(off, 0, 0); ctx.restore(); ctx.save(); ctx.strokeStyle = C.gold; ctx.lineWidth = 10; path(); ctx.stroke(); }
  else { const x = easeInOut(progress) * (W + 200) - 200; ctx.beginPath(); ctx.rect(0, 0, x, H); ctx.clip(); ctx.drawImage(off, 0, 0); ctx.restore(); ctx.save(); rect(x - 16, 0, 16, H, C.gold); }
  ctx.restore();
}
window.renderFrame = (t) => {
  realT = t;
  const i = sceneAt(t), next = SCENES[i + 1], kind = SCENES[i][2];
  if (next && kind && kind !== 'cut' && t >= next[0] - TRANS) {
    drawScene(i, t);
    ctx = offCtx; drawScene(i + 1, t); ctx = mainCtx;
    composite(kind, (t - (next[0] - TRANS)) / TRANS);
  } else drawScene(i, t);
  return canvas.toDataURL('image/jpeg', .95).split(',')[1];
};
window.filmReady = true;
let start; function play(now) { start ??= now; renderFrame(((now - start) / 1000) % DUR); requestAnimationFrame(play); }
if (!new URLSearchParams(location.search).has('render')) requestAnimationFrame(play); else renderFrame(0);
