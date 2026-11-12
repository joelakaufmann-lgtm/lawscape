// Holmes Durable Object: the one bench (idFromName('main')). It owns the daily
// usage counts, the in-flight reservations, a short transcript per player and
// the Anthropic client, so the global cap and the concurrency cap are decided
// in one place. All arithmetic and prompt assembly lives in holmes-logic.mjs.
//
// The API key is read from this.env inside the object and never travels in a
// request. Without a key (and without the dev stub) every ask answers
// `holmes_asleep` and the client shows the scripted sleeping judge.

import { DurableObject } from 'cloudflare:workers';
import Anthropic from '@anthropic-ai/sdk';
import {
  readConfig, holmesEnabled, stubEnabled, dayKey, validateQuestion, createInFlight, checkQuota, buildContext,
  buildMessages, requestFor, parseResponse, classifyError, appendExchange, remainingOf, statusBody, stubResponse,
  STUB_PREFIXES,
} from './holmes-logic.mjs';
import { HOLMES_PERSONA } from './holmes-persona.mjs';

const STUB_SLOW_MS = 3000;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

async function pidFor(email) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(email));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12);
}

export class Holmes extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.inFlight = createInFlight();
    this.client = null;
    this.ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS usage (
        day TEXT NOT NULL, email TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL,
        PRIMARY KEY (day, email))`);
      this.ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS transcript (
        email TEXT PRIMARY KEY, turns TEXT NOT NULL, at INTEGER NOT NULL)`);
    });
  }

  anthropic() {
    if (!this.client) this.client = new Anthropic({ apiKey: this.env.ANTHROPIC_API_KEY, maxRetries: 1 });
    return this.client;
  }

  counts(day, email) {
    const sql = this.ctx.storage.sql;
    const used = sql.exec('SELECT count FROM usage WHERE day = ? AND email = ?', day, email).toArray()[0]?.count ?? 0;
    const total = sql.exec('SELECT COALESCE(SUM(count), 0) AS total FROM usage WHERE day = ?', day).toArray()[0]?.total ?? 0;
    return { used: Number(used), total: Number(total) };
  }

  transcriptOf(email) {
    const row = this.ctx.storage.sql.exec('SELECT turns FROM transcript WHERE email = ?', email).toArray()[0];
    if (!row) return [];
    try {
      const turns = JSON.parse(row.turns);
      return Array.isArray(turns) ? turns : [];
    } catch { return []; }
  }

  recordUse(day, email, now, transcript = null) {
    const sql = this.ctx.storage.sql;
    sql.exec(`INSERT INTO usage (day, email, count, at) VALUES (?, ?, 1, ?)
      ON CONFLICT(day, email) DO UPDATE SET count = count + 1, at = excluded.at`, day, email, now);
    if (transcript) sql.exec('INSERT OR REPLACE INTO transcript (email, turns, at) VALUES (?, ?, ?)', email, JSON.stringify(transcript), now);
    // Lazy rollover: yesterday's rows go the first time anyone asks today.
    sql.exec('DELETE FROM usage WHERE day < ?', day);
    sql.exec('DELETE FROM transcript WHERE at < ?', now - 48 * 60 * 60 * 1000);
  }

  async fetch(request) {
    const url = new URL(request.url);
    const email = request.headers.get('X-Lawscape-Email');
    if (!email) return json({ ok: false, code: 'bad_request' }, 400);
    const now = Date.now();
    const config = readConfig(this.env);
    const enabled = holmesEnabled(this.env);
    const day = dayKey(now);

    switch (`${request.method} ${url.pathname}`) {
      case 'GET /internal/status': {
        const { used, total } = this.counts(day, email);
        return json(statusBody({ enabled, used, total, transcript: this.transcriptOf(email), config }));
      }
      case 'POST /internal/ask':
        return this.ask(request, { email, now, config, enabled, day });
      default:
        return json({ ok: false, code: 'not_found' }, 404);
    }
  }

  async ask(request, { email, now, config, enabled, day }) {
    let body;
    try { body = await request.json(); } catch { return json({ ok: false, code: 'bad_request' }, 400); }
    const valid = validateQuestion(body?.question, config.maxQuestionChars);
    if (!valid.ok) return json({ ok: false, code: valid.code }, 400);
    if (!enabled) return json({ ok: false, code: 'holmes_asleep' }, 503);

    let context = {};
    try { context = JSON.parse(request.headers.get('X-Lawscape-Context') || '{}') || {}; } catch { context = {}; }

    // Check and reserve with no await in between: the isolate is single
    // threaded, so nobody else can slip past the cap while we decide.
    const { used, total } = this.counts(day, email);
    const refused = checkQuota({ used, total, inFlight: this.inFlight.size(), playerInFlight: this.inFlight.has(email) }, config);
    if (refused) return json({ ...refused.body, remaining: remainingOf({ used, total }, config) }, refused.status);
    this.inFlight.reserve(email);

    const stub = stubEnabled(this.env);
    const question = valid.question;
    try {
      const transcript = this.transcriptOf(email);
      const messages = buildMessages({ transcript, question, context: buildContext(context), transcriptTurns: config.transcriptTurns });
      let raw;
      if (stub) {
        if (question.startsWith(STUB_PREFIXES.slow)) await new Promise((resolve) => setTimeout(resolve, STUB_SLOW_MS));
        raw = stubResponse(question);
      } else {
        raw = await this.anthropic().beta.messages.create(requestFor(config, messages, HOLMES_PERSONA), { timeout: config.timeoutMs });
      }
      const parsed = parseResponse(raw);
      const usage = parsed.usage || {};
      console.log('holmes usage', JSON.stringify({
        pid: await pidFor(email), kind: parsed.kind, model: config.model, stub,
        input_tokens: usage.input_tokens ?? null, output_tokens: usage.output_tokens ?? null,
        cache_read_input_tokens: usage.cache_read_input_tokens ?? null, cache_creation_input_tokens: usage.cache_creation_input_tokens ?? null,
      }));

      if (parsed.kind === 'refused') {
        this.recordUse(day, email, now);
        return json({ ok: false, code: 'refused', remaining: remainingOf(this.counts(day, email), config) }, 422);
      }
      if (parsed.kind === 'empty') {
        this.recordUse(day, email, now);
        return json({ ok: false, code: 'provider_error', remaining: remainingOf(this.counts(day, email), config) }, 502);
      }
      const next = appendExchange(transcript, { q: question, a: parsed.text, at: now }, config.transcriptTurns);
      this.recordUse(day, email, now, next);
      return json({
        ok: true, answer: parsed.text, truncated: parsed.truncated,
        remaining: remainingOf(this.counts(day, email), config), transcript: next,
      });
    } catch (error) {
      const info = classifyError(error);
      if (info.countsAsUse) this.recordUse(day, email, now);
      console.error(info.auth ? 'holmes auth failure: check the ANTHROPIC_API_KEY secret' : 'holmes provider error', error?.status ?? '', error?.name ?? '', error?.message ?? error);
      return json({ ok: false, code: info.code, remaining: remainingOf(this.counts(day, email), config) }, info.status);
    } finally {
      this.inFlight.release(email);
    }
  }
}
