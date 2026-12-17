// Online HUD indicator and the "Who's in" roster panel.

import { Actor } from '../entities/actor.js';
import { appearanceLook } from '../data/appearance.js';
import { COSMETICS } from '../data/apprenticeship.js';
import { ZONES } from '../world/zones.js';
import { escapeHtml } from './apprenticeship.js';
import { roomSummary } from '../online/room.js';

const $ = (id) => document.getElementById(id);

const STATUS_TEXT = {
  connecting: 'Connecting to the firm…',
  reconnecting: 'Reconnecting…',
  offline: 'Offline',
  replaced: 'Signed in elsewhere',
  full: 'The firm is full (10 attorneys)',
  expired: 'Session expired',
};

export function setOnlineStatus(status, room = null) {
  const el = $('online-status');
  if (!el) return;
  el.classList.remove('hidden');
  el.dataset.status = status;
  if (status === 'online' && room) {
    const { count } = roomSummary(room);
    el.textContent = `Online · ${count} in the firm`;
  } else {
    el.textContent = STATUS_TEXT[status] || status;
  }
}

export function hideOnlineStatus() {
  $('firm-list').hidden=true;
  const el = $('online-status');
  if (el) el.classList.add('hidden');
}

function zoneName(id, mansion, poolRoom) {
  if (id==='apartment') return mansion ? (poolRoom?'Beach Front Villas · Pool room':'Beach Front Villas · Suite') : 'The Tudor';
  const zone = ZONES[id];
  return zone ? zone.name.replace(/^Hardsell & Firestone — /, '') : 'Away';
}

function openOutfits(list) {
  return new Set([...list.querySelectorAll('details[open]')].map(d=>d.dataset.pid));
}

// Both roster views share the same attorney portrait. Draw on demand, as most
// players leave the roster collapsed while they work.
function attachOutfit(details, person, expanded) {
  details.dataset.pid = person.pid || 'self';
  details.open = expanded.has(details.dataset.pid);
  if (!person.look) return;
  function show() {
    if (!details.open || details.querySelector('.firm-outfit')) return;
    const equipped = person.look.equipped || [];
    const labels = equipped.map(id => COSMETICS.find(item => item.id === id)?.label).filter(Boolean);
    const preview = document.createElement('div');
    preview.className = 'firm-outfit';
    const canvas = document.createElement('canvas');
    canvas.width = 220;
    canvas.height = 312;
    canvas.setAttribute('aria-hidden','true');
    const actor = new Actor(0, 0, appearanceLook({...person.look, name:person.name}, equipped));
    actor.riding = !!(actor.look.sunsetBoard || actor.look.broom);
    const ctx = canvas.getContext('2d');
    ctx.translate(110,299);
    const scale = Math.min(actor.flying ? 2.4 : 2.96, 295 / actor.height);
    ctx.scale(scale,scale);
    actor.draw(ctx,0,0,0,true);
    preview.append(canvas,labels.join(' · ') || 'Tailored suit');
    details.append(preview);
  }
  details.ontoggle = show;
  show();
}

export function renderRoster(body, room, me) {
  const { count } = roomSummary(room);
  const expanded = openOutfits(body);
  const rows = [
    { ...me, flair:room.me?.flair, label: me.label || room.meLabel, you: true },
    ...Object.values(room.players).sort((a, b) => a.name.localeCompare(b.name)),
  ];
  body.innerHTML = `<div class="help-lede"><h3>${count} of 10 in the firm</h3><p>See who’s online and where they are working. Open an outfit to see the attorney’s current look.</p></div>`
    + `<table class="score-table roster-table"><caption>Attorneys online</caption><thead><tr><th scope="col">Attorney</th><th scope="col">Where</th><th scope="col">Desk</th><th scope="col">Status</th></tr></thead><tbody>`
    + rows.map((p) => `<tr${p.you ? ' class="roster-you"' : ''}><th scope="row">${escapeHtml(p.name)}${p.you ? ' <span class="muted">(you)</span>' : ''}${badges(p)}</th><td>${escapeHtml(zoneName(p.zone,p.mansion,p.poolRoom))}</td><td>${escapeHtml(p.desk || '—')}</td><td>${escapeHtml(p.label || '')}</td></tr>`).join('')
    + '</tbody></table>'
    + '<p class="board-note">Your apartment comes with a desk. Hover over a desk on the Associates’ Floor to see who owns it. Private suite residents can open BarMail at the reading table. The chat bar reaches whoever is in the same room as you.</p>';
  body.querySelectorAll('tbody th').forEach((cell,index) => {
    if (!rows[index].look) return;
    const details = document.createElement('details');
    details.innerHTML = '<summary>Outfit</summary>';
    attachOutfit(details, rows[index], expanded);
    cell.append(details);
  });
}

function badges(person){
  return (person.flair||[]).map(label=>'<span class="license-chip">'+escapeHtml(label)+'</span>').join('');
}

let previous='';
export function dockRoster(room,me,connected){
  const dock=$('firm-list');
  dock.hidden=false;
  const [toggle,list]=dock.children;
  if(!toggle.onclick){
    const expand=shown=>{list.hidden=!shown;toggle.setAttribute('aria-expanded',String(shown));};
    toggle.onclick=()=>expand(list.hidden);
    expand(!matchMedia('(max-width:800px)').matches);
  }
  const people=connected?[{...me,you:true,flair:room.me?.flair,label:room.meLabel},...Object.values(room.players).sort((a,b)=>a.name.localeCompare(b.name))]:[];
  const rows=people.map(p=>[p.pid||'self',p.name,p.zone,p.label,p.desk,p.flair,p.mansion,p.poolRoom,p.look]);
  const key=JSON.stringify(rows);
  if(previous===key)return;
  previous=key;
  toggle.textContent=connected?'Who’s in · '+people.length:'Reconnecting…';
  const expanded=openOutfits(list);
  list.replaceChildren();
  for(const p of people){
    const item=document.createElement('details');
    item.innerHTML='<summary>'+escapeHtml(p.name)+(p.you?' · You':'')+'<div>'+badges(p)+'</div><small>'+escapeHtml(zoneName(p.zone,p.mansion,p.poolRoom))+'</small></summary>'+
      escapeHtml((p.desk?'Desk '+p.desk+' · ':'')+(p.label||'Exploring'));
    attachOutfit(item, p, expanded);
    list.append(item);
  }
  return true;
}
