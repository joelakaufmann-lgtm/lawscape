// Online HUD indicator and the "Who's in" roster panel.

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

function zoneName(id) {
  const zone = ZONES[id];
  return zone ? zone.name.replace(/^Hardsell & Firestone — /, '') : 'Away';
}

// me = { name, zone, desk, label }
export function renderRoster(body, room, me) {
  const { count } = roomSummary(room);
  const rows = [
    { name: me.name, flair:room.me?.flair, zone: me.zone, desk: me.desk, label: me.label || room.meLabel, you: true },
    ...Object.values(room.players).sort((a, b) => a.name.localeCompare(b.name)),
  ];
  body.innerHTML = `<div class="help-lede"><h3>${count} of 10 in the firm</h3><p>Everyone signed in right now, where they are, and what they are working on. Status tags come from the game, not from typed text.</p></div>`
    + `<table class="score-table roster-table"><caption>Attorneys online</caption><thead><tr><th scope="col">Attorney</th><th scope="col">Where</th><th scope="col">Desk</th><th scope="col">Status</th></tr></thead><tbody>`
    + rows.map((p) => `<tr${p.you ? ' class="roster-you"' : ''}><th scope="row">${escapeHtml(p.name)}${p.you ? ' <span class="muted">(you)</span>' : ''}${badges(p)}</th><td>${escapeHtml(zoneName(p.zone))}</td><td>${escapeHtml(p.desk || '—')}</td><td>${escapeHtml(p.label || '')}</td></tr>`).join('')
    + '</tbody></table>'
    + '<p class="board-note">Your apartment comes with a desk. Hover over a desk on the Associates’ Floor to see who owns it. Private suite residents can open BarMail at the reading table. The chat bar reaches whoever is in the same room as you.</p>';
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
  const rows=people.map(p=>[p.pid||'self',p.name,p.zone,p.label,p.desk,p.flair]);
  const key=JSON.stringify(rows);
  if(previous===key)return;
  previous=key;
  toggle.textContent=connected?'Who’s in · '+people.length:'Reconnecting…';
  const expanded=new Set([...list.querySelectorAll('details[open]')].map(d=>d.dataset.pid));
  list.replaceChildren();
  for(const p of people){
    const item=document.createElement('details');
    item.dataset.pid=p.pid||'self';item.open=expanded.has(item.dataset.pid);
    item.innerHTML='<summary>'+escapeHtml(p.name)+(p.you?' · You':'')+'<div>'+badges(p)+'</div><small>'+escapeHtml(zoneName(p.zone))+'</small></summary>'+
      escapeHtml((p.desk?'Desk '+p.desk+' · ':'')+(p.label||'Exploring'));
    list.append(item);
  }
}
