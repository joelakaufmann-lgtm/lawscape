// Pure room-state reducer for online presence. The browser feeds every
// server message through `applyRoomMessage` and reacts to the returned
// effects; nothing here touches the DOM, the canvas or the network.

import { clampLabel, deskSeats, sanitizeDeskLabel, sanitizeChat, LIMITS } from './protocol.js';
import { DINING_SEATS } from '../steakhouse.js';
import { FLAG_CODES, FOUNDING_FLAGS } from '../data/court-flags.js';
import { painting } from '../data/paintings.js';

export function newRoom() {
  return { me: null, meLabel: '', players: {}, desks: {}, units: {}, dining: [], moot: null, soldPaintings: new Set(), seq: 0, connected: false };
}

function record(p) {
  const seat = p.desk ? deskSeats()[p.desk] : null;
  return {
    ...(p.mansion ? {mansion:true} : {}),riding:!!p.riding,...(p.flair?.length?{flair:p.flair}:{}), pid: String(p.pid), name: clampLabel(p.name || 'Attorney'), zone: p.zone, inst: Number.isInteger(p.inst) ? p.inst : 0, x: Number(p.x) || 0, y: Number(p.y) || 0,
    path: Array.isArray(p.path) ? p.path.map((s) => ({ x: s[0], y: s[1] })) : [], facing: p.facing === -1 ? -1 : 1,
    activity: p.activity || null, desk: p.desk || null, label: clampLabel(p.label || ''), look: p.look || null,
    ...(seat ? { x: seat.x, y: seat.y } : {}),
  };
}

function freeDesksHeldBy(room, pid) {
  const freed = [];
  for (const [deskId, holder] of Object.entries(room.desks)) {
    if (holder.pid === pid) { delete room.desks[deskId]; freed.push(deskId); }
  }
  return freed;
}

function unitsOf(raw) {
  const units = {};
  for (const [unit, name] of Object.entries(raw && typeof raw === 'object' ? raw : {})) {
    if (/^\d+$/.test(unit)) units[Number(unit)] = clampLabel(name || 'Attorney');
  }
  return units;
}

function flagList(raw){
  return [...new Set([...FOUNDING_FLAGS,...(Array.isArray(raw)?raw.filter(c=>FLAG_CODES.has(c)):[])])];
}
export function applyRoomMessage(room, msg, receivedAt = performance.now()) {
  if (!msg || typeof msg !== 'object' || typeof msg.t !== 'string') return [];
  if (msg.t === 'snapshot') {
    room.moot = msg.moot ?? null;
    room.hearing=msg.hearing ? {...msg.hearing, receivedAt} : null;
    room.me = msg.you ? { pid: String(msg.you.pid), name: clampLabel(msg.you.name || 'Attorney'), unit: Number.isInteger(msg.you.unit) ? msg.you.unit : 0, ...(msg.you.flair?.length?{flair:msg.you.flair}:{}), ...(msg.you.suite ? {suite:msg.you.suite} : {}) } : null;
    room.flags=flagList(msg.flags);
    room.units = unitsOf(msg.units);
    room.soldPaintings = new Set((msg.soldPaintings || []).filter(painting));
    room.dining = msg.dining || [];
    room.players = {};
    for (const p of Array.isArray(msg.players) ? msg.players : []) {
      if (!p || String(p.pid) === room.me?.pid) continue;
      room.players[String(p.pid)] = record(p);
    }
    room.desks = {};
    for (const [deskId, holder] of Object.entries(msg.desks || {})) {
      if (holder && holder.pid) room.desks[deskId] = { pid: String(holder.pid), name: clampLabel(holder.name || 'Attorney'), since: holder.since || 0, label: sanitizeDeskLabel(holder.label) };
    }
    room.seq = Number.isFinite(msg.seq) ? msg.seq : 0;
    room.connected = true;
    return [{ type: 'reset' }];
  }
  if (Number.isFinite(msg.seq)) {
    if (msg.seq <= room.seq) return [{ type: 'duplicate', seq: msg.seq }];
    room.seq = msg.seq;
  }
  const mine = room.me && String(msg.pid) === room.me.pid;
  const player = room.players[String(msg.pid)];
  switch (msg.t) {
    case 'moot':
      room.moot = msg.moot ?? null;
      return [{ type: 'moot' }];
    case 'hearing':
      room.hearing=msg.hearing ? {...msg.hearing, receivedAt} : null;
      return [{type:'hearing'}];
    case 'court_flags':room.flags=flagList(msg.flags);return [];
    case 'painting_sold':
      if (!painting(msg.id)) return [];
      room.soldPaintings.add(msg.id);
      return [{ type: 'painting_sold', id: msg.id }];
    case 'home':
      return msg.home && typeof msg.home === 'object' ? [{ type: 'home', unit: Number(msg.unit), home: msg.home }] : [];
    case 'flair': {
      const target=mine?room.me:player;
      if(target)target.flair=Array.isArray(msg.flair)?msg.flair:[];
      return [{type:'flair'}];
    }
    case 'chair': {
      if (!player || player.zone!==msg.zone) return [];
      Object.assign(player,{x:msg.x,y:msg.y,activity:msg.seated?'sitting':null,path:[]});
      return [{type:'teleport',pid:player.pid}];
    }
    case 'dining': {
      room.dining = msg.visits || [];
      if (!player) return [];
      const visit = room.dining.find((entry) => entry.pid === player.pid);
      if (visit) {
        const { seat } = DINING_SEATS.find((booth) => booth.id === visit.table);
        Object.assign(player, seat, { activity: 'sitting', path: [] });
      } else { player.activity = null; }
      return [{ type: 'teleport', pid: player.pid }];
    }
    case 'joined': {
      if (!msg.p || String(msg.p.pid) === room.me?.pid) return [];
      const existed = !!room.players[String(msg.p.pid)];
      room.players[String(msg.p.pid)] = record(msg.p);
      return [{ type: existed ? 'teleport' : 'spawn', pid: String(msg.p.pid) }];
    }
    case 'left': {
      const pid = String(msg.pid);
      const freed = freeDesksHeldBy(room, pid);
      if (!room.players[pid]) return freed.length ? [{ type: 'desks' }] : [];
      delete room.players[pid];
      return [{ type: 'despawn', pid }, ...(freed.length ? [{ type: 'desks' }] : [])];
    }
    case 'zone': {
      if (mine || !player) return [];
      player.mansion=!!msg.mansion;
      player.zone = msg.zone; player.inst = Number.isInteger(msg.inst) ? msg.inst : 0; player.x = Number(msg.x) || 0; player.y = Number(msg.y) || 0; player.path = [];
      player.desk = null;
      if (player.activity==='sitting') player.activity=null;
      return [{ type: 'teleport', pid: player.pid }];
    }
    case 'board': if(player)player.riding=!!msg.riding;return [];
    case 'moved': {
      if (mine || !player || !Array.isArray(msg.path) || !msg.path.length) return [];
      player.path = msg.path.map((s) => ({ x: s[0], y: s[1] }));
      const last = player.path.at(-1);
      player.x = last.x; player.y = last.y; player.at = msg.at || 0;
      if (player.activity === 'sitting') player.activity = null;
      return [{ type: 'walk', pid: player.pid }];
    }
    case 'desk': {
      const deskId = String(msg.deskId);
      const effects = [{ type: 'desks' }];
      const previous = room.desks[deskId]?.pid || null;
      if (msg.pid) {
        const pid = String(msg.pid);
        freeDesksHeldBy(room, pid);
        room.desks[deskId] = { pid, name: clampLabel(msg.name || 'Attorney'), since: msg.at || 0, label: sanitizeDeskLabel(msg.label) };
        const holder = room.players[pid];
        if (holder) {
          const seat = deskSeats()[deskId];
          holder.desk = deskId; holder.activity = 'sitting'; holder.path = [];
          if (seat) { holder.x = seat.x; holder.y = seat.y; }
          effects.push({ type: 'pose', pid });
        }
        if (pid === room.me?.pid) effects.push({ type: 'ack', t: 'sit', deskId });
      } else {
        delete room.desks[deskId];
        if (previous) {
          const holder = room.players[previous];
          if (holder && holder.desk === deskId) { holder.desk = null; holder.activity = null; effects.push({ type: 'pose', pid: previous }); }
          if (previous === room.me?.pid) effects.push({ type: 'ack', t: 'stand', deskId });
        }
      }
      return effects;
    }
    case 'status': {
      if (mine) { room.meLabel = clampLabel(msg.label || ''); return [{ type: 'me-status' }]; }
      if (!player) return [];
      player.label = clampLabel(msg.label || '');
      player.activity = msg.activity || (player.desk ? 'sitting' : null);
      return [{ type: 'pose', pid: player.pid }];
    }
    case 'look': {
      if (mine || !player) return [];
      player.look = msg.look || null;
      return [{ type: 'look', pid: player.pid }];
    }
    // Firm exchanges use the broadcast sequence, but never enter the saved roster.
    case 'justice':
      if(typeof msg.requestId!=='string'||typeof msg.question!=='string'||msg.question.length>500||
         typeof msg.text!=='string'||msg.text.length>900)return [];
      return [{type:'justice',mine:!!mine,exchange:msg}];
    // Room-scoped or personal notices have no sequence number.
    case 'chat':
      return [{ type: 'chat', pid: String(msg.pid), mine: !!mine, name: clampLabel(msg.name || 'Attorney'), text: sanitizeChat(msg.text), at: Number(msg.at) || 0 }];
    case 'scene':
      return [{ type: 'scene', pid: String(msg.pid), mine: !!mine, at: Number(msg.at) || 0,
        lines: (Array.isArray(msg.lines) ? msg.lines : []).slice(0, LIMITS.sceneLines)
          .map((line) => ({ npc: typeof line?.npc === 'string' ? line.npc : null, text: sanitizeChat(line?.text), delayMs: Math.max(0, Number(line?.delayMs) || 0) }))
          .filter((line) => line.text) }];
    case 'units':
      room.units = unitsOf(msg.units);
      return [{ type: 'units' }];
    case 'ring':
      return [{ type: 'ring', pid: String(msg.pid), name: clampLabel(msg.name || 'Attorney') }];
    case 'rung':
      return [{ type: 'rung', unit: Number(msg.unit) || 0, home: !!msg.home }];
    case 'admitted':
      return [{ type: 'admitted', unit: Number(msg.unit) || 0, ok: !!msg.ok, host: clampLabel(msg.host || 'Attorney'), home: msg.home && typeof msg.home === 'object' ? msg.home : null }];
    case 'evict':
      return [{ type: 'evict', zone: String(msg.zone || 'hallway'), inst: Number(msg.inst) || 1, x: Number(msg.x) || 0, y: Number(msg.y) || 0, host: clampLabel(msg.host || 'Your host') }];
    case 'error':
      return [{ type: 'error', code: String(msg.code || 'error'), detail: String(msg.detail || '') }];
    default:
      return [];
  }
}

export function playersInZone(room, zone, inst = null) {
  return Object.values(room.players).filter((p) => p.zone === zone && (inst === null || (p.inst || 0) === inst));
}

export function deskOccupant(room, deskId) {
  return room.desks[deskId] || null;
}

export function roomSummary(room) {
  const others = Object.values(room.players);
  const byZone = {};
  for (const p of others) byZone[p.zone] = (byZone[p.zone] || 0) + 1;
  return { count: others.length + (room.connected ? 1 : 0), others: others.length, byZone };
}
