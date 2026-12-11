// ---------------------------------------------------------------- live world view (the game's own renderer)
// The world is drawn at 2.4 device pixels per CSS pixel, as on a high-density display, so the game's own
// name tags and speech bubbles (fixed CSS sizes) stay legible in the film.
const K = 2.4; Object.defineProperty(window, 'devicePixelRatio', { get: () => K });
const worldCanvas = document.createElement('canvas'); worldCanvas.className = 'world';
worldCanvas.style.width = `${W / K}px`; worldCanvas.style.height = `${H / K}px`; document.body.appendChild(worldCanvas);
const world = new WorldRenderer(worldCanvas);
const look = (o) => appearanceLook({ shirtColor: '#f3eee1', ...o });
const playerLook = look({ skin: 3, hair: 6, hairStyle: 7, eye: 2, glasses: true, suitColor: '#1f3a5f', tieColor: '#b8912f' });
const LOOKS = {
  priya: look({ skin: 4, hair: 0, hairStyle: 3, eye: 0, suitColor: '#6e2436', tieColor: '#1f3a5f', outfit: 'skirt' }),
  sam: look({ skin: 1, hair: 8, hairStyle: 9, eye: 2, suitColor: '#3f5d4b', tieColor: '#6e2436', glasses: true }),
  morgan: look({ skin: 5, hair: 12, hairStyle: 11, eye: 0, suitColor: '#7a5a3a', tieColor: '#b8912f', facialHair: 4 }),
};
const npcCache = {};
function zoneNpcs(id) {
  return npcCache[id] ??= (ZONES[id].npcs || []).filter((def) => def.id !== 'pet').map((def) => {
    const actor = new Actor(def.x, def.y, typeof def.look === 'function' ? def.look() : def.look, { npc: def });
    if (def.seated) actor.activity = 'sitting';
    return { def, actor };
  });
}
// Deterministic walk: re-simulated from the scene start every frame.
function walker(start, path, speed, elapsed, lk = playerLook) {
  const a = new Actor(start.x, start.y, lk, { speed });
  a.setPath(path.map((p) => ({ ...p })));
  const steps = Math.max(0, Math.floor(elapsed * FPS));
  for (let i = 0; i < steps; i++) a.update(1 / FPS);
  return a;
}
function seated(x, y, lk) { const a = new Actor(x, y, lk); a.activity = 'sitting'; return a; }
// Renders a zone looking at `cam` (grid coords). `shift` moves the subject right on screen (film px).
// Returns a mapper from grid coords to film coords for callouts.
function renderWorld(zoneId, t, { cam, zoom = 1.6, hero = null, remotes = [], extras = [], bubbles = [], npcs = null, shift = 0 }) {
  const zone = ZONES[zoneId];
  const d = shift / zoom / 64;
  const eye = { x: cam.x - d, y: cam.y + d, draw() {} };
  const list = [...extras];
  if (hero) list.push({ depth: actorDepth(zone, hero), draw: (c, tt) => { const s = gridToScreen(hero.x, hero.y); hero.draw(c, s.x, s.y, tt, true); } });
  world.zoom = zoom / K; world.focus = null; world.bubbles = bubbles;
  world.render(zone, eye, npcs || zoneNpcs(zoneId), null, t, remotes, list);
  ctx.drawImage(worldCanvas, 0, 0, W, H);
  return (gx, gy, dy = 0) => { const s = world.worldToScreen(gx, gy); return { x: s.x * K, y: s.y * K + dy * zoom }; };
}
