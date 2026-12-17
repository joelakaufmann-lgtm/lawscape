import { JUSTICE_SOURCES } from '../js/data/justice-sources.js';
import { researchOpinions } from './justice-clerk.mjs';
import { CHIEF_MODEL, justicesEnabled, justiceStub, justiceRequest, parseJusticeResponse, validateJusticeRequest } from './justice-logic.mjs';

const failure = (status, code) => ({ status, body: { ok: false, code } });

function rehearsal(id) {
  const passageId = Object.keys(JUSTICE_SOURCES[id].passages)[0];
  const text = 'This is a local test. The source below comes from the selected Justice’s writing. No model was called.';
  return { stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify({ ...(JUSTICE_SOURCES[id].historical?{profile:'Test profile. '+JUSTICE_SOURCES[id].prompt}:{}), mode: 'record', passageId, text, references:[], research:'' }) }] };
}

export async function handleJustice(env, email, body, account, room, provider) {
  const input = validateJusticeRequest(body);
  if (!input) return failure(400, 'bad_request');
  if (!justicesEnabled(env)) return failure(503, 'disabled');
  const savedZone=await account.atCourt();
  if (!savedZone) return failure(409, 'closed');
  const { justiceId, requestId } = input;
  const slot = await room.reserveJustice(email, requestId, justiceId, savedZone);
  if (!slot.ok) return failure(slot.code === 'closed' || slot.code === 'duplicate' ? 409 : 429, slot.code);
  try {
    const stub = justiceStub(env);
    const raw = stub ? rehearsal(justiceId) : await provider(env, justiceRequest(env, input));
    const answer = parseJusticeResponse(justiceId, raw, input.question);
    if (!answer) {
      console.warn('justice-service', raw?.stop_reason === 'max_tokens' ? 'output_limit' : 'invalid_response');
      return failure(502, 'provider_error');
    }
    const {research,...reply}=answer;
    // Confirm the provider's actual model only to the asker. A local
    // rehearsal or a configured model name alone cannot earn this label.
    if (!stub && [CHIEF_MODEL, 'claude-opus-5-5'].includes(raw.model)) reply.model = raw.model;
    if(research && !stub)reply.leads=await researchOpinions(env, research);
    return { status: 200, body: { ok: true, requestId, justiceId, ...reply, remaining: slot.remaining, stub } };
  } catch (error) {
    // Never log or forward provider exceptions, credentials or the question.
    const timeout = error?.name === 'APIConnectionTimeoutError';
    const http = Number.isInteger(error?.status) && error.status >= 400 && error.status < 600;
    console.warn('justice-service', timeout ? 'timeout' : http ? 'http_' + error.status : 'connection_error');
    return timeout ? failure(504, 'timeout') : failure(502, 'provider_error');
  } finally {
    // Interrupted calls also release automatically after the slot's deadline.
    await room.finishJustice(email, requestId).catch(() => {});
  }
}

// Legacy clients promised a private exchange. They must reload and see the
// sharing notice before their questions can enter the firm chat.
export async function handleFirmJustice(env,email,body,account,room,provider) {
  if(body?.share!=='firm')return failure(400,'sharing_required');
  const {share,...payload}=body;
  const {requestId,justiceId}=payload;
  const result=await handleJustice(env,email,payload,account,room,provider);
  // Refusals and questions that cannot be grounded stay with the asker.
  if(!result.body.ok || result.body.mode==='unsupported')return result;
  const {mode,text,source,references,stub}=result.body;
  const problem=await room.publishJustice(email,{
    requestId,justiceId,question:payload.question.trim(),mode,text,source:source||null,
    references:references||[],stub:!!stub,
  });
  if(problem)return failure(problem==='busy'?429:409,problem);
  return result;
}
