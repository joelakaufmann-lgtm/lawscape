// FirmRoom Durable Object: the single shared presence room ("main"). Thin
// adapter over server/room-logic.mjs using the WebSocket Hibernation API.
//
// Presence is not persisted: each socket's attachment carries its connection
// record plus the room seq it last saw, and the room is rebuilt from
// `ctx.getWebSockets()` at the start of every handler. A 60 s alarm closes
// idle sockets; pings are answered by the runtime without waking the object.
//
// Two small SQLite tables do persist: the apartment register (who holds which
// of the ten units in The Tudor) and the firm's billable-hours board.

import { DurableObject } from 'cloudflare:workers';
import { installRegistry, expireCredentials, registryAction, publicFlair, visitorLedger, nextExpiry } from './registry.mjs';
import { BAR_FLAGS } from '../js/data/court-flags.js';
import { LIMITS } from '../js/online/protocol.js';
import { createRoom, onConnect, onMessage, onLeave, onProgress, sweepIdle } from './room-logic.mjs';
import { DEFAULT_PRESENCE } from './account-logic.mjs';
import { installPaintings, soldPaintings, claimPainting } from './paintings.mjs';
import { canVisitJustice, installJusticeQuota, reserveJusticeQuota } from './justice-quota.mjs';
import { juryFile, publishDiscussion } from './mock-court.mjs';

const SWEEP_MS = 60_000;
const PING = '{"v":1,"t":"ping"}';
const PONG = '{"v":1,"t":"pong"}';

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

async function accountKey(email) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function pidFor(email){return (await accountKey(email)).slice(0,12);}

function readAttachment(ws) {
  try { return ws.deserializeAttachment() || null; } catch { return null; }
}

export class FirmRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(PING, PONG));
    this.units = null;
    this.ctx.blockConcurrencyWhile(async () => {
      const sql = this.ctx.storage.sql;
      installRegistry(sql);
      installPaintings(sql);
      installJusticeQuota(sql);
      sql.exec('CREATE TABLE IF NOT EXISTS practices (id INTEGER PRIMARY KEY, cases_json TEXT NOT NULL)');
      this.practices=JSON.parse(sql.exec('SELECT cases_json FROM practices WHERE id=1').toArray()[0]?.cases_json||'{}');
      // Keep only the active shared argument across socket hibernation.
      // The input history is too large for a socket attachment.
      sql.exec('CREATE TABLE IF NOT EXISTS live_moot (id INTEGER PRIMARY KEY, state TEXT NOT NULL)');
      this.moot = JSON.parse(sql.exec('SELECT state FROM live_moot WHERE id=1').toArray()[0]?.state || 'null');
      sql.exec('CREATE TABLE IF NOT EXISTS world (id INTEGER PRIMARY KEY,epoch INTEGER,firstDay INTEGER,age INTEGER)');
      sql.exec('CREATE TABLE IF NOT EXISTS units (unit INTEGER PRIMARY KEY, pid TEXT NOT NULL, name TEXT NOT NULL, home TEXT, at INTEGER NOT NULL)');
      sql.exec('CREATE TABLE IF NOT EXISTS board (run_id TEXT PRIMARY KEY, pid TEXT NOT NULL, name TEXT NOT NULL, minutes INTEGER NOT NULL, cases INTEGER NOT NULL, ended INTEGER NOT NULL, at INTEGER NOT NULL)');
      // 0.11: the Paper Stack columns, added to boards that predate them.
      const columns = sql.exec('PRAGMA table_info(board)').toArray().map((row) => row.name);
      if (!columns.includes('paperstack')) sql.exec('ALTER TABLE board ADD COLUMN paperstack INTEGER NOT NULL DEFAULT 0');
      if (!columns.includes('paperstack_lines')) sql.exec('ALTER TABLE board ADD COLUMN paperstack_lines INTEGER NOT NULL DEFAULT 0');
      // 0.12: the deposition board columns.
      for (const column of ['depo_points', 'depo_caught', 'depo_calls', 'depo_runs']) {
        if (!columns.includes(column)) sql.exec(`ALTER TABLE board ADD COLUMN ${column} INTEGER NOT NULL DEFAULT 0`);
      }
    });
  }

  async claimPainting(email, id) {
    const owner = await accountKey(email);
    const { won, first } = this.ctx.storage.transactionSync(() => claimPainting(this.ctx.storage.sql, id, owner));
    if (first) {
      for (const ws of this.ctx.getWebSockets()) this.send(ws, { v: 1, t: 'painting_sold', id });
    }
    return won;
  }

  async registry(email,body){
    const owner=await accountKey(email);
    const manager=this.env.REGISTRY_ADMIN_EMAIL?.trim().toLowerCase();
    let applicant=null;
    if(body?.op==='email_review'&&email===manager&&typeof body.email==='string'){
      const contact=body.email.trim().toLowerCase();
      if(contact!==manager&&contact.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)){
        const accounts=this.env.ACCOUNT;
        const account=accounts.get(accounts.idFromName(contact));
        if(!await account.hasCharacter())return {ok:false,message:'Check the applicant’s firm sign-in address.'};
        applicant={email:contact,owner:await accountKey(contact)};
      }
    }
    if(body?.op==='submit_license'&&!await this.env.ACCOUNT.get(this.env.ACCOUNT.idFromName(email)).hasCharacter())
      return {ok:false,message:'Create a firm attorney before applying.'};
    let atBar=false;
    if(body?.op==='sign_ledger' && body.signed===true){
      const accounts=this.env.ACCOUNT;
      const zone=await accounts.get(accounts.idFromName(email)).atCourt();
      const conn=this.ctx.getWebSockets('email:'+email).map(readAttachment).find(a=>a?.conn&&!a.closed)?.conn;
      atBar=zone==='registry' && conn?.owner===owner && conn.joined && !conn.ended && conn.zone===zone;
    }
    const sql=this.ctx.storage.sql;
    const now=Date.now();
    const result=this.ctx.storage.transactionSync(()=>{
      expireCredentials(sql,now);
      return registryAction(sql,{email,owner,applicant,atBar,admin:!!manager&&manager===email,enabled:!!manager},body,now);
    });
    this.refreshFlair(now);
    await this.ensureAlarm();
    return result;
  }

  refreshFlair(now){
    const {room,sockets}=this.rebuild();
    const areas=visitorLedger(this.ctx.storage.sql,now);
    const key=JSON.stringify(areas);
    if(this.lastVisitorAreas!==key){
      this.lastVisitorAreas=key;
      const msg={v:1,t:'visitor_ledger',seq:++room.seq,areas};
      for(const ws of sockets.values())this.send(ws,msg);
    }
    for(const conn of room.conns.values()){
      if(!conn.owner)continue;
      const flair=publicFlair(this.ctx.storage.sql,conn.owner,now);
      if(JSON.stringify(flair)===JSON.stringify(conn.flair||[]))continue;
      conn.flair=flair;
      const msg={v:1,t:'flair',pid:conn.pid,flair,seq:++room.seq};
      for(const ws of sockets.values())this.send(ws,msg);
    }
    this.persist(room,sockets);
  }

  loadUnits() {
    if (this.units) return this.units;
    this.units = {};
    for (const row of this.ctx.storage.sql.exec('SELECT unit, pid, name, home, at FROM units').toArray()) {
      let home = null;
      try { home = row.home ? JSON.parse(row.home) : null; } catch { home = null; }
      this.units[Number(row.unit)] = { pid: row.pid, name: row.name, at: Number(row.at), home };
    }
    return this.units;
  }

  saveUnits(units) {
    const sql = this.ctx.storage.sql;
    sql.exec('DELETE FROM units');
    for (const [unit, tenant] of Object.entries(units)) {
      sql.exec('INSERT INTO units (unit, pid, name, home, at) VALUES (?, ?, ?, ?, ?)', Number(unit), tenant.pid, tenant.name, tenant.home ? JSON.stringify(tenant.home) : null, tenant.at);
    }
  }

  // One line per run on the firm board; a run keeps climbing until it ends.
  recordRun(pid, run, now) {
    if (!run || typeof run.runId !== 'string' || !Number.isInteger(run.minutes)) return;
    const sql = this.ctx.storage.sql;
    const stack = Number.isInteger(run.paperstack) && run.paperstack > 0 ? run.paperstack : 0;
    const depo = run.depo && typeof run.depo === 'object' ? run.depo : {};
    const count = (value) => (Number.isInteger(value) && value > 0 ? value : 0);
    sql.exec(`INSERT INTO board (run_id, pid, name, minutes, cases, ended, at, paperstack, paperstack_lines, depo_points, depo_caught, depo_calls, depo_runs) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(run_id) DO UPDATE SET name = excluded.name, minutes = excluded.minutes, cases = excluded.cases, ended = excluded.ended, at = excluded.at,
        paperstack = MAX(board.paperstack, excluded.paperstack), paperstack_lines = CASE WHEN excluded.paperstack >= board.paperstack THEN excluded.paperstack_lines ELSE board.paperstack_lines END,
        depo_points = MAX(board.depo_points, excluded.depo_points), depo_caught = MAX(board.depo_caught, excluded.depo_caught), depo_calls = MAX(board.depo_calls, excluded.depo_calls), depo_runs = MAX(board.depo_runs, excluded.depo_runs)`,
    run.runId.slice(0, 64), pid, String(run.name || 'Attorney').slice(0, LIMITS.nameChars), run.minutes, Number.isInteger(run.casesDone) ? run.casesDone : 0, run.ended ? 1 : 0, now,
    stack, stack ? (Number.isInteger(run.paperstackLines) ? run.paperstackLines : 0) : 0, count(depo.points), count(depo.caught), count(depo.calls), count(depo.runs));
    sql.exec(`DELETE FROM board WHERE run_id NOT IN (SELECT run_id FROM board ORDER BY minutes DESC, at DESC LIMIT 200)
      AND run_id NOT IN (SELECT run_id FROM board WHERE paperstack > 0 ORDER BY paperstack DESC, at ASC LIMIT 50)
      AND run_id NOT IN (SELECT run_id FROM board WHERE depo_points > 0 ORDER BY depo_points DESC, at ASC LIMIT 50)`);
  }

  boardRows() {
    return this.ctx.storage.sql.exec('SELECT pid, name, minutes, cases, ended, at FROM board ORDER BY minutes DESC, at ASC LIMIT 10').toArray()
      .map((row) => ({ pid: row.pid, name: row.name, billableMs: Number(row.minutes) * 60000, casesDone: Number(row.cases), ended: !!row.ended, at: Number(row.at) }));
  }

  // The deposition board: points first, then the share of right calls.
  depoRows() {
    return this.ctx.storage.sql.exec('SELECT pid, name, depo_points, depo_caught, depo_calls, depo_runs, at FROM board WHERE depo_points > 0 ORDER BY depo_points DESC, at ASC LIMIT 10').toArray()
      .map((row) => ({ pid: row.pid, name: row.name, points: Number(row.depo_points), caught: Number(row.depo_caught), calls: Number(row.depo_calls), runs: Number(row.depo_runs), accuracy: Number(row.depo_calls) ? Math.round((Number(row.depo_caught) / Number(row.depo_calls)) * 100) : 0, at: Number(row.at) }));
  }

  // Paper Stack's top filers: the best verified game per run.
  stackRows() {
    return this.ctx.storage.sql.exec('SELECT pid, name, paperstack, paperstack_lines, at FROM board WHERE paperstack > 0 ORDER BY paperstack DESC, at ASC LIMIT 10').toArray()
      .map((row) => ({ pid: row.pid, name: row.name, score: Number(row.paperstack), lines: Number(row.paperstack_lines), at: Number(row.at) }));
  }

  // Rebuild the live room from the hibernated sockets' attachments.
  rebuild() {
    const room = createRoom({ units: this.loadUnits() });
    room.practices=this.practices;
    room.moot = this.moot;
    const sockets = new Map();
    for (const ws of this.ctx.getWebSockets()) {
      const att = readAttachment(ws);
      if (!att || att.closed || !att.conn) continue;
      room.conns.set(att.cid, att.conn);
      sockets.set(att.cid, ws);
      if (Number.isInteger(att.seq) && att.seq > room.seq) room.seq = att.seq;
    }
    return { room, sockets };
  }

  persist(room, sockets) {
    for (const [cid, ws] of sockets) {
      const conn = room.conns.get(cid);
      if (!conn) continue;
      try { ws.serializeAttachment({ cid, seq: room.seq, conn }); } catch { /* socket already gone */ }
    }
  }

  send(ws, msg) {
    try { ws.send(JSON.stringify(msg)); } catch { /* closing socket */ }
  }

  apply(fx, room, sockets) {
    if (room.mootDirty) {
      this.moot = room.moot;
      if (this.moot) this.ctx.storage.sql.exec('INSERT OR REPLACE INTO live_moot VALUES(1,?)', JSON.stringify(this.moot));
      else this.ctx.storage.sql.exec('DELETE FROM live_moot WHERE id=1');
    }
    if(room.practiceDirty)this.ctx.storage.sql.exec('INSERT OR REPLACE INTO practices VALUES(1,?)',JSON.stringify(room.practices));
    for (const { cid, msg } of fx.unicast) {
      const ws = sockets.get(cid);
      if (msg.t === 'snapshot') {
        msg.soldPaintings = soldPaintings(this.ctx.storage.sql);
        msg.visitorAreas=visitorLedger(this.ctx.storage.sql,Date.now());
        msg.flags = BAR_FLAGS; // Keep older clients on the same fixed display.
      }
      if (ws) this.send(ws, msg);
    }
    for (const { msg, except } of fx.broadcast) {
      for (const [cid, ws] of sockets) {
        if (cid === except || !room.conns.has(cid)) continue;
        this.send(ws, msg);
      }
    }
    for (const { cid, code, reason } of fx.close) {
      const ws = sockets.get(cid);
      if (!ws) continue;
      try { ws.serializeAttachment({ cid, closed: true }); } catch { /* ignore */ }
      try { ws.close(code, reason); } catch { /* already closed */ }
      sockets.delete(cid);
    }
    if (fx.units) this.saveUnits(room.units);
    this.persist(room, sockets);
  }

  // Only firm-internal RPC callers see this. The browser never supplies time.
  session() {
    return this.ctx.storage.sql.exec('SELECT epoch,firstDay,age FROM world WHERE id=1').toArray()[0];
  }

  world(email) {
    const conn=this.ctx.getWebSockets('email:'+email).map(readAttachment).find(a=>a?.conn&&!a.closed)?.conn;
    const world=this.session();
    const atHome = conn?.joined && conn.zone === 'apartment' && !conn.guestOf && conn.inst === (conn.unit || conn.suite);
    return conn&&world?{...world,first:conn.first,guest:!!conn.guestOf,atHome,dinner:conn.zone==='steakhouse'?conn.dinner:null}:null;
  }

  // RPC receives no conversation text. Recheck the live socket after all
  // awaits, then check and debit both allowances in the same transaction.
  async reserveJustice(email, requestId, justiceId, savedZone) {
    const [owner, token] = await Promise.all([accountKey(email), accountKey(requestId)]);
    const conn = this.ctx.getWebSockets('email:' + email).map(readAttachment).find(a => a?.conn && !a.closed)?.conn;
    const now = Date.now();
    if ((this.moot && savedZone === 'courtroom') || conn?.zone!==savedZone || !canVisitJustice(conn, this.session(), now, justiceId)) return { ok: false, code: 'closed' };
    return this.ctx.storage.transactionSync(() => reserveJusticeQuota(this.ctx.storage.sql, owner, token, now, this.env));
  }

  async reserveJury(email, requestId, session) {
    const [owner,token] = await Promise.all([accountKey(email),accountKey(requestId)]);
    const conn = this.ctx.getWebSockets('email:'+email).map(readAttachment).find(a=>a?.conn && !a.closed)?.conn;
    const now = Date.now();
    const file = session && juryFile(this,conn,session,now);
    if (!conn?.joined || conn.zone !== 'district_court' || conn.ended || conn.hearing || (session && !file))
      return {ok:false,code:'closed'};
    const slot = this.ctx.storage.transactionSync(() => reserveJusticeQuota(this.ctx.storage.sql,owner,token,now,this.env));
    return file && slot.ok ? {...slot,state:file.state} : slot;
  }

  publishJury(email,session,jury) {
    const {room,sockets} = this.rebuild();
    const owner = this.ctx.getWebSockets('email:'+email).map(readAttachment).find(a=>a?.conn && !a.closed);
    const fx = {unicast:[],broadcast:[],close:[]};
    if (!publishDiscussion(room,fx,room.conns.get(owner?.cid),session,jury,Date.now())) return false;
    this.apply(fx,room,sockets);
    return true;
  }

  async finishJustice(email, requestId) {
    const [owner, token] = await Promise.all([accountKey(email), accountKey(requestId)]);
    this.ctx.storage.sql.exec('UPDATE justice_asks SET until_ms=0 WHERE owner=? AND token=?', owner, token);
  }

  // Only the Worker may publish a complete exchange. Use the authenticated
  // socket for attribution. No question, answer or source enters storage.
  publishJustice(email,exchange){
    const {room,sockets}=this.rebuild();
    const owner=this.ctx.getWebSockets('email:'+email).map(readAttachment).find(a=>a?.conn&&!a.closed);
    const sender=room.conns.get(owner?.cid);
    const now=Date.now();
    if((room.moot && sender?.zone === 'courtroom') || !canVisitJustice(sender,this.session(),now,exchange.justiceId))return 'closed';
    const recent=sender.justiceIds||[];
    if(recent.includes(exchange.requestId))return 'duplicate';
    sender.justiceIds=[...recent.slice(-31),exchange.requestId];
    const msg={v:1,t:'justice',seq:++room.seq,pid:sender.pid,name:sender.name,...exchange};
    for(const [cid,ws] of sockets)if(room.conns.get(cid)?.joined)this.send(ws,msg);
    this.persist(room,sockets);
    return null;
  }

  async ensureAlarm() {
    const at=await this.ctx.storage.getAlarm();
    const next=Math.min(Date.now()+SWEEP_MS,...[...this.rebuild().room.conns.values()].map(c=>c.hearing?.until||c.student?.until||Infinity));
    if(at===null||at>next)await this.ctx.storage.setAlarm(next);
  }

  async fetch(request) {
    const url = new URL(request.url);
    const email = request.headers.get('X-Lawscape-Email');
    if (!email) return json({ ok: false, code: 'bad_request' }, 400);

    if (request.method === 'POST' && url.pathname === '/internal/progress') {
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, code: 'bad_request' }, 400); }
      const pid = await pidFor(email);
      const { room, sockets } = this.rebuild();
      const fx = onProgress(room, pid, body || {});
      this.recordRun(pid, body?.run, Date.now());
      this.apply(fx, room, sockets);
      return json({ ok: true });
    }

    if (request.method === 'GET' && url.pathname === '/internal/board') return json({ ok: true, rows: this.boardRows(), stack: this.stackRows(), depo: this.depoRows(), you: await pidFor(email) });

    if (url.pathname === '/ws' && request.headers.get('Upgrade')?.toLowerCase() === 'websocket') {
      let presence = { ...DEFAULT_PRESENCE };
      try { presence = { ...presence, ...JSON.parse(request.headers.get('X-Lawscape-Presence') || '{}') }; } catch { /* defaults */ }
      const owner=await accountKey(email);
      const pid=owner.slice(0,12);
      const cid = crypto.randomUUID();
      const now = Date.now();

      const { room, sockets } = this.rebuild();
      const flair=publicFlair(this.ctx.storage.sql,owner,now);
      let world=this.session();
      // The same sol continues across empty rooms and reconnects.
      const first=!world?.epoch;
      if(first){
        world={epoch:now,firstDay:world?.firstDay||1,age:world?.age||0};
        this.ctx.storage.sql.exec('INSERT OR REPLACE INTO world VALUES(1,?,?,?)',now,world.firstDay,world.age);
      }
      const fx=onConnect(room,{...presence,cid,pid,owner,flair},now);
      const conn=room.conns.get(cid);
      if(conn){
        conn.first=first;
        for(const {msg} of fx.unicast)if(msg.t==='snapshot')msg.world={...world,first};
      }

      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, [`email:${email}`]);
      server.serializeAttachment({ cid, seq: room.seq, conn: room.conns.get(cid) ?? null, closed: !room.conns.has(cid) });
      sockets.set(cid, server);
      // A close issued before the 101 reaches the client is lost, and one
      // issued from a timer never finishes its TCP teardown. The Worker is
      // told via a header to call /internal/close once the handshake is done.
      const deferred = fx.close.find((entry) => entry.cid === cid);
      fx.close = fx.close.filter((entry) => entry.cid !== cid);
      this.apply(fx, room, sockets);
      const headers = new Headers();
      if (deferred) headers.set('X-Lawscape-Close', JSON.stringify({ cid, code: deferred.code, reason: deferred.reason }));
      await this.ensureAlarm();
      return new Response(null, { status: 101, webSocket: client, headers });
    }

    if (request.method === 'POST' && url.pathname === '/internal/close') {
      let body;
      try { body = await request.json(); } catch { return json({ ok: false, code: 'bad_request' }, 400); }
      for (const ws of this.ctx.getWebSockets()) {
        const att = readAttachment(ws);
        if (!att || att.cid !== body?.cid) continue;
        if (body.reason === 'full') this.send(ws, { v: 1, t: 'error', code: 'full', detail: `the floor holds ${LIMITS.roomCapacity} attorneys; try again later` });
        try { ws.close(body.code, body.reason); } catch { /* already gone */ }
      }
      return json({ ok: true });
    }

    return json({ ok: false, code: 'not_found' }, 404);
  }

  async webSocketMessage(ws, message) {
    const att = readAttachment(ws);
    if (!att || att.closed) return;
    const { room, sockets } = this.rebuild();
    if (!sockets.has(att.cid)) sockets.set(att.cid, ws);
    const raw = typeof message === 'string' ? message : '';
    const fx = onMessage(room, att.cid, raw || { binary: true }, Date.now());
    this.apply(fx, room, sockets);
    if([...room.conns.values()].some(c=>c.student||c.hearing))await this.ensureAlarm();
  }

  async webSocketClose(ws, code, reason, _wasClean) {
    await this.leave(ws, 'left');
    // Complete the close handshake for client-initiated closes.
    try { ws.close(code >= 1000 && code !== 1005 && code !== 1006 ? code : 1000, String(reason || '').slice(0, 120)); } catch { /* already closed */ }
  }

  async webSocketError(ws, _error) {
    await this.leave(ws, 'error');
  }

  async leave(ws, reason) {
    const att = readAttachment(ws);
    if (!att || att.closed) return;
    const { room, sockets } = this.rebuild();
    const now=Date.now();
    const fx = onLeave(room, att.cid, reason, now);
    sockets.delete(att.cid);
    this.apply(fx, room, sockets);
    try { ws.serializeAttachment({ cid: att.cid, closed: true }); } catch { /* ignore */ }
  }

  async alarm() {
    const { room, sockets } = this.rebuild();
    const now = Date.now();
    const lastSeen = (conn) => {
      const ws = sockets.get(conn.cid);
      const ping = ws ? this.ctx.getWebSocketAutoResponseTimestamp(ws) : null;
      return Math.max(conn.lastAt || 0, ping ? ping.getTime() : 0);
    };
    const fx = sweepIdle(room, now, lastSeen);
    this.apply(fx, room, sockets);
    expireCredentials(this.ctx.storage.sql,now);
    this.refreshFlair(now);
    const next=nextExpiry(this.ctx.storage.sql);
    if(Object.keys(this.practices).length&&!room.conns.size&&!next)await this.ctx.storage.setAlarm(now+30000);
    if(room.conns.size || next)await this.ctx.storage.setAlarm(Math.min(next||Infinity,...[...room.conns.values()].map(c=>c.hearing?.until||c.student?.until||Infinity),room.conns.size?now+Math.min(SWEEP_MS,LIMITS.idleMs):Infinity));
  }
}
