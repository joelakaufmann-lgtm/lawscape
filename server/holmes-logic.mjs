// Pure logic for the online firm's AI judge: configuration, quota arithmetic,
// prompt assembly, response parsing and the local stub. The Durable Object in
// server/holmes.mjs owns storage, the in-flight reservations' lifetime and the
// Anthropic client; this module touches none of them (no SDK import, no
// Date.now()) so `node --test` covers it without Cloudflare or npm install.

import { practicePack } from '../js/data/practice-packs.js';

export const DEFAULTS = Object.freeze({
  model: 'claude-opus-5-5',
  effort: 'medium',
  dailyPerPlayer: 10,
  dailyTotal: 100,
  maxInFlight: 2,
  maxQuestionChars: 500,
  maxTokens: 1024,
  timeoutMs: 40_000,
  transcriptTurns: 3,
});

const EFFORTS = ['low', 'medium', 'high'];
const MAX_NAME_CHARS = 40;
const MAX_ANSWER_CHARS = 4000;

function positiveInt(value, fallback) {
  const n = Number.parseInt(String(value ?? ''), 10);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export function readConfig(env = {}) {
  const model = typeof env.HOLMES_MODEL === 'string' && env.HOLMES_MODEL.trim() ? env.HOLMES_MODEL.trim() : DEFAULTS.model;
  const effort = EFFORTS.includes(env.HOLMES_EFFORT) ? env.HOLMES_EFFORT : DEFAULTS.effort;
  return {
    model,
    effort,
    dailyPerPlayer: positiveInt(env.HOLMES_DAILY_PER_PLAYER, DEFAULTS.dailyPerPlayer),
    dailyTotal: positiveInt(env.HOLMES_DAILY_TOTAL, DEFAULTS.dailyTotal),
    maxInFlight: positiveInt(env.HOLMES_MAX_IN_FLIGHT, DEFAULTS.maxInFlight),
    maxQuestionChars: positiveInt(env.HOLMES_MAX_QUESTION_CHARS, DEFAULTS.maxQuestionChars),
    maxTokens: DEFAULTS.maxTokens,
    timeoutMs: DEFAULTS.timeoutMs,
    transcriptTurns: DEFAULTS.transcriptTurns,
  };
}

// The stub answers for free under `wrangler dev`; it is never active where
// Access is configured, the same rule as the dev identity bypass.
export function stubEnabled(env = {}) {
  return env.HOLMES_STUB === '1' && !env.ACCESS_AUD;
}

export function holmesEnabled(env = {}) {
  return (typeof env.ANTHROPIC_API_KEY === 'string' && env.ANTHROPIC_API_KEY.trim().length > 0) || stubEnabled(env);
}

// Quota days roll over at midnight UTC; nothing needs an alarm because every
// count is keyed by the day it belongs to.
export function dayKey(now) {
  return new Date(now).toISOString().slice(0, 10);
}

export function validateQuestion(raw, maxChars = DEFAULTS.maxQuestionChars) {
  if (typeof raw !== 'string') return { ok: false, code: 'bad_question' };
  // eslint-disable-next-line no-control-regex
  const question = raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();
  if (!question || question.length > maxChars) return { ok: false, code: 'bad_question' };
  return { ok: true, question };
}

// One question in flight per player, and a count for the global cap.
export function createInFlight() {
  const players = new Map();
  return {
    reserve(email) {
      if (players.has(email)) return false;
      players.set(email, 1);
      return true;
    },
    release(email) { players.delete(email); },
    has(email) { return players.has(email); },
    size() { return players.size; },
  };
}

const refuse = (status, code) => ({ status, body: { ok: false, code } });

// null when the question may proceed, else the response to send instead.
export function checkQuota({ used = 0, total = 0, inFlight = 0, playerInFlight = false }, config = DEFAULTS) {
  if (playerInFlight) return refuse(503, 'busy');
  if (used >= config.dailyPerPlayer) return refuse(429, 'quota_player');
  if (total + inFlight >= config.dailyTotal) return refuse(429, 'quota_global');
  if (inFlight >= config.maxInFlight) return refuse(503, 'busy');
  return null;
}

export function buildContext({ name, ethics, practicePack: packId } = {}) {
  const attorney = typeof name === 'string' && name.trim() ? name.trim().slice(0, MAX_NAME_CHARS) : 'unknown';
  const score = Number.isFinite(ethics) ? String(Math.round(ethics)) : 'unknown';
  const pack = typeof packId === 'string' ? practicePack(packId).label : 'unknown';
  return `<bench_context>\nAttorney: ${attorney}\nEthics score: ${score}\nStudy pack: ${pack}\n</bench_context>`;
}

export function wrapQuestion(question) {
  const safe = String(question).replace(/<\/?player_question>/gi, '[tag removed]');
  return `<player_question>\n${safe}\n</player_question>`;
}

// Prior exchanges come from the Durable Object, never from the browser. Only
// the final turn carries the context block so the cached prefix stays stable
// across players: tools → system → messages, and the system block never moves.
export function buildMessages({ transcript = [], question, context, transcriptTurns = DEFAULTS.transcriptTurns }) {
  const prior = transcript.slice(-transcriptTurns);
  const messages = [];
  for (const turn of prior) {
    messages.push({ role: 'user', content: [{ type: 'text', text: wrapQuestion(turn.q) }] });
    messages.push({ role: 'assistant', content: [{ type: 'text', text: String(turn.a) }] });
  }
  messages.push({ role: 'user', content: [{ type: 'text', text: context }, { type: 'text', text: wrapQuestion(question) }] });
  return messages;
}

export function requestFor(config, messages, persona) {
  return {
    model: config.model,
    max_tokens: config.maxTokens,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: config.effort },
    system: [{ type: 'text', text: persona, cache_control: { type: 'ephemeral' } }],
    messages,
  };
}

export function parseResponse(res) {
  if (!res || typeof res !== 'object') return { kind: 'empty' };
  if (res.stop_reason === 'refusal') return { kind: 'refused', usage: res.usage ?? null };
  const text = (Array.isArray(res.content) ? res.content : [])
    .filter((block) => block && block.type === 'text' && typeof block.text === 'string')
    .map((block) => block.text)
    .join('\n')
    .trim()
    .slice(0, MAX_ANSWER_CHARS);
  if (!text) return { kind: 'empty', usage: res.usage ?? null };
  return { kind: 'answer', text, truncated: res.stop_reason === 'max_tokens', usage: res.usage ?? null };
}

// Duck-typed on the SDK's error shape so this module never imports it.
export function classifyError(error) {
  const status = Number.isInteger(error?.status) ? error.status : null;
  const name = typeof error?.name === 'string' ? error.name : '';
  const timeout = /Timeout/i.test(name);
  return {
    code: 'provider_error',
    status: 502,
    countsAsUse: timeout,
    auth: status === 401 || status === 403,
    retryable: status === 429 || status === 529 || /Connection/i.test(name),
  };
}

export function appendExchange(transcript = [], exchange, max = DEFAULTS.transcriptTurns) {
  return [...transcript, exchange].slice(-max);
}

export function remainingOf({ used = 0, total = 0 }, config = DEFAULTS) {
  return { player: Math.max(0, config.dailyPerPlayer - used), global: Math.max(0, config.dailyTotal - total) };
}

export function statusBody({ enabled, used = 0, total = 0, transcript = [], config = DEFAULTS }) {
  return {
    ok: true,
    enabled: !!enabled,
    remaining: remainingOf({ used, total }, config),
    limits: { perPlayer: config.dailyPerPlayer, total: config.dailyTotal, maxQuestionChars: config.maxQuestionChars },
    transcript: transcript.map(({ q, a, at }) => ({ q, a, at })),
  };
}

// The stub mirrors the SDK response shape so the DO runs the same parsing.
// Prefixes let the smoke test reach every branch without spending tokens.
export const STUB_PREFIXES = Object.freeze({ refuse: '!refuse', error: '!error', slow: '!slow' });

export function stubResponse(question) {
  const q = String(question);
  if (q.startsWith(STUB_PREFIXES.error)) {
    const error = new Error('stub provider error');
    error.status = 500;
    throw error;
  }
  const usage = { input_tokens: 42, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
  if (q.startsWith(STUB_PREFIXES.refuse)) return { stop_reason: 'refusal', stop_details: { type: 'refusal', category: null }, content: [], usage };
  const text = [
    '[stub] Counsel, the bench is in rehearsal and no model was consulted.',
    'The question, stripped down: what the court would do with your facts.',
    'In a Holmesian register: the life of this answer has not been logic; it has been a fixture in a test file.',
    'Confidence: Low. This reply was generated locally by HOLMES_STUB=1.',
  ].join('\n');
  return { stop_reason: 'end_turn', content: [{ type: 'text', text }], usage: { ...usage, output_tokens: 64 } };
}
