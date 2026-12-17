// HUD: gold counter, Ethics health bar, streak pips, zone name, toasts,
// OSRS-style yellow hover text, and the minimap (illuminated floor plan).

import { state, maxEthics } from '../state.js';
import { formatBillableTime } from '../data/work.js';
import { now } from '../clock.js';
import { displayedBillableMs } from '../progress.js';

const $ = (id) => document.getElementById(id);

let lastStats, lastTravel;
export function updateHUD() {
  if(lastTravel!==!!state.teleport){
    lastTravel=!!state.teleport;
    const travel=$('btn-travel');
    travel.classList.toggle('instant',lastTravel);
    travel.firstElementChild.innerHTML=lastTravel?
      '<svg viewBox="0 0 36 26" width="36" height="26" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><ellipse cx="17" cy="18" rx="15" ry="5"/><path d="M4 18a13 13 0 1 1 26 0M10 17Q13 8 17 5Q21 8 24 17M6 12Q15 16 27 12" opacity=".7"/><path d="M28 1l1.7 5L35 8l-5.3 1.8L28 15l-1.7-5.2L21 8l5.3-2z" stroke="none" fill="#ffda8d"/><circle cx="17" cy="18" r="2" fill="#ffda8d" stroke="none"/></svg>':'↗';
    travel.lastElementChild.textContent=lastTravel?'Instant teleport':'Travel';
    travel.setAttribute('aria-label',lastTravel?'Instant teleport · Open dome map':'Open travel menu');
  }
  const cap=maxEthics(),time=formatBillableTime(displayedBillableMs());
  const remaining = Math.max(0, Math.ceil((state.slowUntil - now()) / 1000));
  const key=[state.gold,cap,state.ethics,state.streak,time,remaining].join('|');
  if(key===lastStats)return;
  lastStats=key;
  $('stat-gold').querySelector('b').textContent = Math.floor(state.gold).toLocaleString();
  const pct = Math.max(0, Math.min(1, state.ethics / cap));
  const fill = $('ethics-fill');
  fill.style.width = `${pct * 100}%`;
  fill.className = pct > 0.5 ? 'ok' : pct > 0.25 ? 'warn' : 'danger';
  $('ethics-num').textContent = `${state.ethics}/${cap}`;

  const streakEl = $('stat-streak');
  streakEl.querySelector('b').textContent = `x${state.streak}`;
  streakEl.classList.toggle('hot', state.streak >= 2);

  $('stat-billable').querySelector('b').textContent = time;
  const movement = $('movement-status');
  movement.classList.toggle('hidden', !remaining);
  movement.textContent = remaining ? `Slow walking · ${remaining}s` : '';
}

export function setZoneName(name) {
  $('hud-zone').textContent = name;
}

let toastTimer = null;
export function toast(msg, ms = 2800) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), ms);
}

export function hoverLabel(text, x, y) {
  const el = $('hoverlabel');
  if (!text) {
    el.classList.add('hidden');
    return;
  }
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.classList.remove('hidden');
}

// Rebuild the plan only when furniture visibility, size or location changes.
// In particular, never rescan the whole street for every moving dot.
const floorPlans=new WeakMap();
const visibilityChecks=new WeakMap();
export function drawMinimap(zone, player, walkable, remotes = []) {
  const canvas = $('minimap');
  const ctx = canvas.getContext('2d');
  const pad = 8;
  const sx = (canvas.width - pad * 2) / zone.w;
  const sy = (canvas.height - pad * 2) / zone.h;
  const s = Math.min(sx, sy);
  const ox = (canvas.width - s * zone.w) / 2;
  const oy = (canvas.height - s * zone.h) / 2;

  if(!visibilityChecks.has(zone))visibilityChecks.set(zone,zone.props.filter(p=>p.visible));
  const mask=visibilityChecks.get(zone).map(p=>Number(!!p.visible())).join('');
  let lastPlan=floorPlans.get(zone);
  if(!lastPlan || lastPlan.mask!==mask || lastPlan.width!==canvas.width || lastPlan.height!==canvas.height){
    const plan=document.createElement('canvas');
    plan.width=canvas.width;plan.height=canvas.height;
    const brush=plan.getContext('2d');
    brush.fillStyle = '#0a121dee';
    brush.fillRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < zone.h; y++) {
      for (let x = 0; x < zone.w; x++) {
        if (!walkable(x, y)) {
          brush.fillStyle = '#344655';
          brush.fillRect(ox + x * s, oy + y * s, s + 0.5, s + 0.5);
        }
      }
    }
    brush.fillStyle = '#ffaf63';
    for (const portal of zone.portals) {
      brush.beginPath();
      brush.arc(ox + (portal.x + 0.5) * s, oy + (portal.y + 0.5) * s, Math.max(2.5, s * 0.6), 0, Math.PI * 2);
      brush.fill();
    }
    lastPlan={mask,width:canvas.width,height:canvas.height,plan};
    floorPlans.set(zone,lastPlan);
  }
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(lastPlan.plan,0,0);
  ctx.fillStyle = '#8be5bc';
  for (const remote of remotes) {
    ctx.beginPath();
    ctx.arc(ox + (remote.actor.x + 0.5) * s, oy + (remote.actor.y + 0.5) * s, Math.max(2.5, s * 0.55), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(ox + (player.x + 0.5) * s, oy + (player.y + 0.5) * s, Math.max(3, s * 0.7), 0, Math.PI * 2);
  ctx.fill();
  // frame like a plan drawing
  ctx.strokeStyle = '#8d9caa';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox, oy, s * zone.w, s * zone.h);
}
