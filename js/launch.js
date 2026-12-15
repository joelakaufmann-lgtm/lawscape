// Launch page and live, read-only room directory. Never restore or save a player here.
import { chamberVisitors } from './data/mars-court.js';
import { upperFloor } from './data/legalquants.js';
import { CAMPUS, DISTRICTS } from './data/campus.js';
import { ZONES } from './world/zones.js';
import { WorldRenderer } from './engine/renderer.js';
import { Actor } from './entities/actor.js';
import { appearanceLook } from './data/appearance.js';
import { createTraffic } from './entities/vehicles.js';

const $ = id => document.getElementById(id);
const sections = [...document.querySelectorAll('main section')];
const places = Object.keys(CAMPUS);
const select = $('place');
const canvas = $('campus-view');
let current, renderer, preview, frame, lastFrame = 0;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

for (const [district, name] of Object.entries(DISTRICTS)) {
  const group = document.createElement('optgroup');
  group.label = name;
  for (const [id, [area, label]] of Object.entries(CAMPUS)) {
    if (district === area) group.append(new Option(label, id));
  }
  select.append(group);
}
select.value = 'law_library';
select.onchange = selectRoom;
function selectRoom() {
  const id = select.value;
  const [area, name, activity] = CAMPUS[id];
  $('district').textContent = String(select.selectedIndex + 1).padStart(2,'0') + ' / ' + places.length + ' · ' + DISTRICTS[area];
  $('place-name').textContent = name;
  $('activity').textContent = activity;
  $('visit').href = 'game.html#visit=' + (upperFloor(id)?'lq_lobby':id);
  canvas.setAttribute('aria-label', 'Game view of ' + name);
  const zone = ZONES[id];
  const visitor = new Actor(zone.spawn.x, zone.spawn.y, appearanceLook({}));
  const occupants = id === 'supreme_chambers' ? chamberVisitors(360) : zone.npcs;
  const npcs = occupants.map(def => {
    const actor = new Actor(def.x,def.y,typeof def.look==='function'?def.look():def.look,{npc:def});
    if (def.seated) actor.activity='sitting';
    if (def.facing) actor.facing=def.facing;
    return {actor,def};
  });
  preview = {zone,visitor,npcs,traffic:createTraffic(zone,0)};
  renderer ??= new WorldRenderer(canvas);
  renderer.directory = true;
  renderer.setZoom(.6);
  renderer.resize();
  lastFrame = 0;
}
function animate(ms) {
  if ($('inside').hidden) return;
  frame = requestAnimationFrame(animate);
  if (ms - lastFrame < (reduced.matches ? 250 : 50)) return;
  const {zone,visitor,npcs,traffic} = preview;
  if (!reduced.matches) traffic?.update(Math.min(.1,(ms-lastFrame)/1000));
  renderer.render(zone,visitor,npcs,null,reduced.matches ? 0 : ms/1000,[],traffic?.drawables() || []);
  lastFrame = ms;
}
function stepRoom(by) {
  select.selectedIndex = (select.selectedIndex + by + places.length) % places.length;
  selectRoom();
}
$('back-room').onclick = () => stepRoom(-1);
$('next-room').onclick = () => stepRoom(1);
function showScene() {
  current = Math.max(0, sections.findIndex(s => '#' + s.id === location.hash));
  document.querySelector('dialog[open]')?.close();
  document.querySelector('.tour').dataset.scene = sections[current].id;
  sections.forEach((s,i) => s.hidden = i !== current);
  document.querySelectorAll('nav a').forEach((link,i) => {
    if (i === current) link.setAttribute('aria-current','step');
    else link.removeAttribute('aria-current');
  });
  cancelAnimationFrame(frame);
  $('art').hidden = !$('inside').hidden;
  if (!$('inside').hidden) {
    selectRoom();
    frame = requestAnimationFrame(animate);
  }
  window.scrollTo(0,0);
}
function move(by) {
  location.hash = sections[(current + by + sections.length) % sections.length].id;
}
$('prev').onclick = () => move(-1);
$('next').onclick = () => move(1);
$('resources').onclick = () => $('guide').showModal();
$('art').onclick = () => {
  const img = sections[current].querySelector('img');
  const target = $('lightbox').querySelector('img');
  target.src = img.src;
  target.alt = img.alt;
  $('lightbox').showModal();
};
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = e => { if(e.target === dialog) dialog.close(); };
}
addEventListener('hashchange',showScene);
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]') || e.target === select || e.altKey || e.metaKey || e.ctrlKey) return;
  if (e.key === 'ArrowRight') move(1);
  if (e.key === 'ArrowLeft') move(-1);
});
showScene();
