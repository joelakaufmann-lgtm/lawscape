// Account Durable Object: one per e-mail (idFromName). Thin adapter over
// server/account-logic.mjs — the document lives under the 'doc' key and the
// idempotency ledger in a SQLite table, trimmed to the latest 200 rows per
// client.

import { reserve } from './reservations.mjs';
import { mapAllowance } from './techieray.mjs';
import { reserveName, reserveLesson } from './jev.mjs';
import { DurableObject } from 'cloudflare:workers';
import { visitorStops } from '../js/data/mars-court.js';
import { painting } from '../js/data/paintings.js';
import { verifyWrit } from '../js/writs.js';
import { purchasePainting } from './paintings.mjs';
import { loadDoc, applyAccountAction, settleOnRead, presenceOf, meOf, boardRowOf } from './account-logic.mjs';

const LEDGER_ROWS_PER_CLIENT = 200;
// FirmRoom checks the live socket and the selected Justice's current schedule.
const JUSTICE_ZONES = new Set(['courtroom', 'district_court', 'supreme_chambers', 'judges_chambers', ...visitorStops]);

function progressOf(doc) {
  const presence = presenceOf(doc);
  const row = boardRowOf(doc);
  // `run` omits the raw millisecond count on purpose: it changes every tick.
  return { look:presence.look,table:presence.table,riding:presence.riding,teleport:presence.teleport,zone:presence.zone,visited:presence.visited,name: presence.name, streak: presence.streak, documentsReviewed: presence.documentsReviewed, home: presence.home,
    run: row ? { runId: row.runId, name: row.name, minutes: row.minutes, casesDone: row.casesDone, ended: row.ended, paperstack: row.paperstack, paperstackLines: row.paperstackLines, depo: row.depo } : null };
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

export class Account extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS ledger (
        client_id TEXT NOT NULL, seq INTEGER NOT NULL, response TEXT NOT NULL, at INTEGER NOT NULL,
        PRIMARY KEY (client_id, seq))`);
      const pending = this.ctx.storage.kv.get('pendingPainting');
      if (pending) await this.finishPainting(pending);
    });
  }

  reserveClerkSearch() { return reserve(this.ctx.storage.kv, Date.now(), 'clerkSearches', 20); }

  mapAllowance(action,id) { return mapAllowance(this.ctx.storage.kv, Date.now(), action,id); }

  reserveNpcQuestion() { return reserveLesson(this.ctx.storage.kv, Date.now()); }

  reserveLawyerName() { return reserveName(this.ctx.storage.kv, Date.now()); }

  finishPainting(order) {
    return purchasePainting(this.ctx.storage, this.ledger(), order, (email, id) => {
      const firm = this.env.FIRM;
      return firm.get(firm.idFromName('main')).claimPainting(email, id);
    });
  }

  ledger() {
    const sql = this.ctx.storage.sql;
    return {
      get(clientId, seq) {
        const row = sql.exec('SELECT response FROM ledger WHERE client_id = ? AND seq = ?', clientId, seq).toArray()[0];
        return row ? JSON.parse(row.response) : null;
      },
      put(clientId, seq, response) {
        sql.exec('INSERT OR REPLACE INTO ledger (client_id, seq, response, at) VALUES (?, ?, ?, ?)', clientId, seq, JSON.stringify(response), Date.now());
        sql.exec(`DELETE FROM ledger WHERE client_id = ? AND seq NOT IN (
          SELECT seq FROM ledger WHERE client_id = ? ORDER BY seq DESC LIMIT ?)`, clientId, clientId, LEDGER_ROWS_PER_CLIENT);
      },
    };
  }

  async load(email, now) {
    return loadDoc(await this.ctx.storage.get('doc'), email, now);
  }

  async hasCharacter() {
    return !!(await this.ctx.storage.get('doc'))?.character;
  }

  async atCourt() {
    const character = (await this.ctx.storage.get('doc'))?.character;
    return character?.runStatus !== 'ended' && JUSTICE_ZONES.has(character?.zone)
      ? character.zone : null;
  }

  async fetch(request) {
    const url = new URL(request.url);
    const email = request.headers.get('X-Lawscape-Email');
    if (!email) return json({ ok: false, code: 'bad_request' }, 400);
    // Read the body before loading the account so an alarm cannot update
    // the document during a pending request body read.
    let body;
    if(request.method==='POST'){
      try{body=await request.json();}catch{return json({ok:false,code:'bad_request'},400);}
    }
    const now = Date.now();
    if (request.method === 'POST' && url.pathname === '/internal/act'
        && body?.action?.type === 'buy_upgrade' && painting(body.action.id)) {
      // Keep the balance stable across the remote claim. Only painting orders
      // need this gate. No client-provided price, owner, or approval is trusted.
      return this.ctx.blockConcurrencyWhile(async () => {
        const res = await this.finishPainting({ email, now, clientId: body.clientId, seq: body.seq, id: body.action.id });
        const response = json(res.body, res.status);
        if (res.body.ok) {
          const current = await this.load(email, now);
          response.headers.set('X-Lawscape-Progress', JSON.stringify({ email, ...progressOf(current) }));
        }
        return response;
      });
    }
    // Resolve the proof before reading state so no account write can interleave.
    const writ = body?.action?.type === 'redeem_writ' ? await verifyWrit(body.action.proof) : null;
    const doc = await this.load(email, now);

    switch (`${request.method} ${url.pathname}`) {
      case 'GET /internal/me':
        return json(meOf(doc, email));
      case 'GET /internal/presence':
        return json(presenceOf(doc));
      case 'GET /internal/state': {
        const res = settleOnRead(doc, now);
        if (res.changed) await this.ctx.storage.put('doc', doc);
        return json(res.body, res.status);
      }
      case 'POST /internal/act': {
        const before = progressOf(doc);
        const res = applyAccountAction(doc, body, now, Math.random, () => crypto.randomUUID(), this.ledger(),body?.world,null,writ);
        if (res.changed) await this.ctx.storage.put('doc', doc);
        const after = progressOf(doc);
        const response = json(res.body, res.status);
        // Tell the Worker to push trusted numbers to the room when they moved.
        if (res.body.ok && (res.body.ended || JSON.stringify(before) !== JSON.stringify(after))) {
          response.headers.set('X-Lawscape-Progress', JSON.stringify({ email, ...after }));
        }
        return response;
      }
      default:
        return json({ ok: false, code: 'not_found' }, 404);
    }
  }
}
