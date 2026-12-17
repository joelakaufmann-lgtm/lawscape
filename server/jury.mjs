import { newPractice, decide, mockTurn, trialExhibits } from '../js/data/mock-court.js';
import { judges } from '../js/data/district-trial.js';
import { JURY_FOCUS, jurySeats } from '../js/data/jury.js';
import { justicesEnabled, justiceStub, CHIEF_MODEL } from './justice-logic.mjs';

const ids = Object.keys(JURY_FOCUS);
const fail = (status, code) => ({status, body:{ok:false, code}});

// Online private trials have no server file. Reconstruct them from bounded
// choice IDs. Never forward a client transcript, name, role or typed question.
export function replayTrial(judge, moves) {
  if (typeof judge !== 'string' || !Object.hasOwn(judges, judge) || !Array.isArray(moves) || moves.length > 60) return null;
  let state = newPractice('district_court', judge, 0);
  for (const move of moves) {
    state = decide(state, mockTurn(state).turn, state.rev, move, 0);
    if (!state) return null;
  }
  return state.step === 'gap' ? state : null;
}

export function juryRequest(state, focus) {
  return {
    model: CHIEF_MODEL, max_tokens: 2300,
    system: 'Chair a public classroom exercise for LawScape as the fictional Chief Justice Roberts robot. Do not impersonate a real person, quote a Justice, describe private deliberations or predict a vote. Use only the fictional Mars record. The trial judge has finished. Invite the four jurors to explain their reasoning. Begin with the chosen focus and arrange all four IDs once in a useful order. For each ID write one short neutral question that its supplied answer will address. Let later questions follow up a specific detail from an earlier response. End with a separate open question to counsel about missing evidence. Every line must end in a question mark and fit 180 characters. No speaker labels, legal advice, external law, verdicts or links.',
    messages: [{role:'user',content:JSON.stringify({focus, exhibits:trialExhibits,
      trialJudgeQuestion:judges[state.judge], panel:jurySeats(state).map(({id, name, response})=>({id,name,response}))})}],
    output_config: {effort:'low', format:{type:'json_schema',schema:{
      type:'object', additionalProperties:false, required:['order','questions','closing'],
      properties:{
        order:{type:'array',items:{type:'string',enum:ids}},
        questions:{type:'object',additionalProperties:false,required:ids,properties:Object.fromEntries(ids.map(id=>[id,{type:'string'}]))},
        closing:{type:'string'},
      },
    }}},
  };
}

export function parseChair(raw, focus) {
  if (raw?.model !== CHIEF_MODEL || raw.stop_reason !== 'end_turn' || !Array.isArray(raw.content)) return null;
  const blocks = raw.content.filter(b=>b?.type === 'text');
  if (blocks.length !== 1) return null;
  let data;
  try { data = JSON.parse(blocks[0].text); } catch { return null; }
  const {order,questions,closing} = data || {};
  if (!Array.isArray(order) || order.length !== ids.length || order[0] !== focus || !ids.every(id=>order.includes(id))) return null;
  const valid = s => typeof s === 'string' && s.length <= 180 && s.length >= 8 && s.endsWith('?')
    && !/[\u0000-\u001f<>"“”`]|https?:|www\.|\b(?:guilty|convict|acquit|vote|verdict)\b/i.test(s);
  if (!valid(closing) || !ids.every(id=>valid(questions?.[id]))) return null;
  return {order, questions:Object.fromEntries(ids.map(id=>[id,questions[id]])), closing};
}

export async function handleJury(env, email, input, account, room, provider) {
  const {requestId, focus, session, judge, moves} = input || {};
  if (typeof requestId !== 'string' || !/^[a-zA-Z0-9_-]{12,64}$/.test(requestId) ||
      typeof focus !== 'string' || !Object.hasOwn(JURY_FOCUS,focus) ||
      (session !== null && (typeof session !== 'string' || !session || session.length > 160))) return fail(400,'bad_request');
  const local = session === null && replayTrial(judge, moves);
  if (session === null && !local) return fail(400,'bad_record');
  if (!justicesEnabled(env)) return fail(503,'disabled');
  if (await account.atCourt() !== 'district_court') return fail(409,'closed');
  const slot = await room.reserveJury(email, requestId, session);
  if (!slot.ok) return fail(slot.code === 'closed' ? 409 : 429, slot.code);
  try {
    const state = local || slot.state;
    const stub = justiceStub(env);
    const chair = stub ? null : parseChair(await provider(env, juryRequest(state, focus)), focus);
    if (!stub && !chair) return fail(502,'provider_error');
    const jury = {focus, chair, stub};
    if (session && !await room.publishJury(email,session,jury)) return fail(409,'closed');
    return {status:200,body:{ok:true,jury,requestId}};
  } catch {
    return fail(502,'provider_error');
  } finally {
    await room.finishJustice(email, requestId).catch(()=>{});
  }
}
