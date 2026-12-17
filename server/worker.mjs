// LawScape online Worker: serves the static build from ./dist (Workers Static
// Assets), the account API under /api/*, and the presence room at /ws.
//
// Identity comes from Cloudflare Access (see server/access.mjs); the Durable
// Objects never see client headers, only the ones built here.

import { jevName, jevLesson, lessonRequest } from './jev.mjs';
import { identify } from './access.mjs';
import { mapRequest } from './techieray.mjs';
import { FirmRoom } from './firm-room.mjs';
import { Account } from './account.mjs';
import { Holmes } from './holmes.mjs';
import { clerkRequest, courtListenerEnabled, searchCaseLaw } from './justice-clerk.mjs';
import { handleFirmJustice } from './justice.mjs';
import { handleJury } from './jury.mjs';
import { generateJustice } from './justice-provider.mjs';
import { justicesEnabled, justiceStub } from './justice-logic.mjs';

export { FirmRoom, Account, Holmes };

const MAX_BODY_BYTES = 64 * 1024;
const JSON_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };

function json(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });
}

const unauthenticated = () => json({ ok: false, code: 'unauthenticated' }, 401);
const badRequest = () => json({ ok: false, code: 'bad_request' }, 400);

function accountFor(env, email) {
  return env.ACCOUNT.get(env.ACCOUNT.idFromName(email));
}

function firmRoom(env) {
  return env.FIRM.get(env.FIRM.idFromName('main'));
}

function internal(path, email, init = {}) {
  const headers = new Headers(init.headers || {});
  headers.set('X-Lawscape-Email', email);
  return new Request(`https://lawscape.internal${path}`, { ...init, headers });
}

// Re-emit a Durable Object response with the public headers only.
function relay(response) {
  const headers = new Headers(JSON_HEADERS);
  return new Response(response.body, { status: response.status, headers });
}

async function readJsonBody(request) {
  const length = Number(request.headers.get('Content-Length') || 0);
  if (length > MAX_BODY_BYTES) return null;
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) return null;
  try { return JSON.parse(text); } catch { return null; }
}

async function handleApi(request, env, ctx, url, identity) {
  const route = `${request.method} ${url.pathname}`;
  const { email } = identity;

  if (route === 'GET /api/login') return Response.redirect(new URL('/game?online=1', url).toString(), 302);
  if (route === 'GET /api/me') return relay(await accountFor(env, email).fetch(internal('/internal/me', email)));
  if (route === 'GET /api/account/state') return relay(await accountFor(env, email).fetch(internal('/internal/state', email)));

  if (route === 'POST /api/account/act') {
    const body = await readJsonBody(request);
    if (!body || typeof body !== 'object' || Array.isArray(body) || !body.action || typeof body.action !== 'object') return badRequest();
    const needsRoom=['sleep','day_checkpoint','set_zone','arrange_paintings','coffee','cafe_eat','wear_suit','legacy_suit','apprenticeship_equip'].includes(body.action.type)
      || (body.action.type === 'select_music' && body.action.device === 'apartment_speakers');
    const world=needsRoom?await firmRoom(env).world(email):null;
    if(!world && ['sleep','day_checkpoint'].includes(body.action.type))return badRequest();
    const response = await accountFor(env, email).fetch(internal('/internal/act', email, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({...body,world}),
    }));
    const progress = response.headers.get('X-Lawscape-Progress');
    if (progress) {
      await firmRoom(env).fetch(internal('/internal/progress', email, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: progress,
      })).catch(() => {});
    }
    return relay(response);
  }

  if (route === 'GET /api/regulatory' || route === 'POST /api/regulatory') {
    const search = request.method === 'POST';
    if (search && (request.headers.get('Origin') !== url.origin ||
        request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json')) return badRequest();
    if(search && url.protocol!=='https:' && !identity.dev)return badRequest();
    const result = await mapRequest(accountFor(env,email), env, search ? await readJsonBody(request) : undefined);
    return json(result.body, result.status);
  }

  if (route === 'POST /api/ask-clerk') {
    if(request.headers.get('Origin')!==url.origin ||
       request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')return badRequest();
    const input=clerkRequest(await readJsonBody(request));
    if(!input)return badRequest();
    if(!courtListenerEnabled(env))return json({ok:false,code:'disabled'},503);
    if(!await accountFor(env,email).reserveClerkSearch())return json({ok:false},429);
    const results=await searchCaseLaw(env,input);
    return results?json({ok:true,results}):json({ok:false,code:'unavailable'},503);
  }

  if (route === 'POST /api/ask-npc') {
    if(request.headers.get('Origin')!==url.origin ||
       request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')return badRequest();
    const input=lessonRequest(await readJsonBody(request));
    if(!input)return badRequest();
    if(!env.TYPESAFE_API_KEY)return json({ok:false},503);
    if(!await accountFor(env,email).reserveNpcQuestion())return json({ok:false},429);
    const match=await jevLesson(env.TYPESAFE_API_KEY,input);
    return match?json({ok:true,...match}):json({ok:false},503);
  }

  if (route === 'POST /api/lawyer-name') {
    if(request.headers.get('Origin')!==url.origin || request.headers.get('Content-Type')!=='application/json')return badRequest();
    if(!env.TYPESAFE_API_KEY)return json({ok:false},503);
    if(!await accountFor(env,email).reserveLawyerName())return json({ok:false},429);
    const name=await jevName(env.TYPESAFE_API_KEY);
    return name?json({ok:true,name}):json({ok:false},503);
  }

  if (route === 'POST /api/registry') {
    if(request.headers.get('Origin')!==url.origin || request.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json')return badRequest();
    const body=await readJsonBody(request);
    if(!body||typeof body.op!=='string'||JSON.stringify(body).length>4096)return badRequest();
    const result=await firmRoom(env).registry(email,body);
    return json(result,result.ok?200:400);
  }

  if (route === 'GET /api/board') return relay(await firmRoom(env).fetch(internal('/internal/board', email)));

  if (route === 'POST /api/ask-justice' || route === 'POST /api/jury') {
    if (request.headers.get('Origin') !== url.origin ||
        request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json') return badRequest();
    const body = await readJsonBody(request);
    const handler = route === 'POST /api/jury' ? handleJury : handleFirmJustice;
    const result = await handler(env, email, body, accountFor(env, email), firmRoom(env), generateJustice);
    return json(result.body, result.status);
  }

  return json({ ok: false, code: 'not_found' }, 404);
}

async function handleSocket(request, env, ctx, identity) {
  if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') return json({ ok: false, code: 'upgrade_required' }, 426);
  const { email } = identity;
  let presence = null;
  try {
    const response = await accountFor(env, email).fetch(internal('/internal/presence', email));
    if (response.ok) presence = await response.json();
  } catch { /* defaults below */ }
  if (!presence) presence = { name: 'Attorney', look: null, streak: 0, documentsReviewed: 0 };

  const headers = new Headers({
    Upgrade: 'websocket',
    Connection: 'Upgrade',
    'X-Lawscape-Email': email,
    'X-Lawscape-Presence': JSON.stringify(presence),
  });
  for (const name of ['Sec-WebSocket-Key', 'Sec-WebSocket-Version']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const response = await firmRoom(env).fetch(new Request('https://lawscape.internal/ws', { method: 'GET', headers }));
  const close = response.headers.get('X-Lawscape-Close');
  if (close && response.webSocket) {
    // Room full: let the handshake finish, then close from a request context.
    ctx.waitUntil(new Promise((resolve) => setTimeout(resolve, 250)).then(() => firmRoom(env).fetch(internal('/internal/close', email, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: close,
    }))).catch(() => {}));
    return new Response(null, { status: 101, webSocket: response.webSocket });
  }
  return response;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // /health sits outside the Access-protected paths so the title screen can detect
    // the server before anyone logs in; /api/health stays for local tooling.
    if (url.pathname === '/health' || url.pathname === '/api/health') return json({
      ok: true, online: true, v: 1, jev: !!env.TYPESAFE_API_KEY,
      courtListener: courtListenerEnabled(env), justices: justicesEnabled(env), ...(justiceStub(env) ? { justicesStub: true } : {}),
    });
    if (url.pathname === '/api/logout') return Response.redirect(new URL('/cdn-cgi/access/logout', url).toString(), 302);

    if (url.pathname === '/ws' || url.pathname.startsWith('/api/')) {
      const identity = await identify(request, env);
      if (!identity) return unauthenticated();
      try {
        return url.pathname === '/ws' ? await handleSocket(request, env, ctx, identity) : await handleApi(request, env, ctx, url, identity);
      } catch (error) {
        console.error('lawscape online error', error?.stack || error);
        return json({ ok: false, code: 'server_error' }, 500);
      }
    }

    return env.ASSETS.fetch(request);
  },
};
