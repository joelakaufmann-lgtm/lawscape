import { MOOT_CHARS, MOOT_INPUTS } from './moot-limits.js';

// The pinned Ask Supreme Court 0.3.1 runner ships as classic scripts so the
// game can also open over file://. Each data series writes a single window
// property. Serialize loads per property and keep only its latest request.
const latest = new Map();

function load(file, key) {
  const previous = latest.get(key);
  if (previous?.file === file) return previous.promise;
  const start = () => new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const fail = () => {
      script.remove();
      reject(new Error('Could not open the oral argument materials. Try again.'));
    };
    script.src = 'assets/mars/rehearsal/' + file;
    script.onerror = fail;
    script.onload = () => {
      const value = window[key];
      if (!value) return fail();
      if (key === 'BRIEF_PACKET' || key === 'RECORDING') delete window[key];
      script.remove();
      resolve(value);
    };
    document.head.append(script);
  });
  const promise = Promise.resolve(previous?.promise).then(start, start);
  latest.set(key, { file, promise });
  promise.catch(() => {
    if (latest.get(key)?.promise === promise) latest.delete(key);
  });
  return promise;
}

export async function mootCases() {
  return load('cases.js', 'CASES');
}

export async function mootPacket(docket, recorded = false) {
  const item = (await mootCases()).find(entry => entry.docket === docket);
  if (!item) throw new Error('Choose a case from the oral argument calendar.');
  if (recorded && item.scheduled) throw new Error('This scheduled case has no recording. Use the briefs.');
  const [packet, record] = await Promise.all([
    load('briefs/' + docket + '.js', 'BRIEF_PACKET'),
    recorded ? load('recordings/' + docket + '.js', 'RECORDING') : null,
    load('exchange.js', 'Exchange').then(() => load('hearing.js', 'Hearing')),
  ]);
  if (packet.docket !== docket || packet.date !== item.date || packet.cutoff >= item.date ||
      packet.evidenceThrough > packet.cutoff || packet.filings.some(f => f.date > packet.evidenceThrough) ||
      !packet.dockets.every(d => packet.excluded.includes(d)) ||
      packet.panel.some(p => packet.nonparticipation.includes(p.surname))) {
    throw new Error('Could not verify the case, date and participating bench.');
  }
  if (record && (record.docket !== docket || record.date !== item.date)) {
    throw new Error('Recording and docket do not match.');
  }
  return { packet, record };
}

export function mootQuestions(record) {
  return record?.turns.filter(turn => turn.question && turn.jid && turn.advocate) || [];
}

export function mootAdvocate(packet, question) {
  const normalize = name => name?.replace(/^Gen\. /, '');
  return packet.advocates.findIndex(a => normalize(a.name) === normalize(question?.advocate));
}

export function mootSpeech({ step }) {
  if (!step?.jid) return '';
  if (!step.follow) return step.question;
  // Exchange's only interpolated prompt echoes a citation from counsel.
  // Keep it in the captions, out of the device's potentially remote reader.
  return step.question.replace(/^Which words in .+ (supply your rule|control)\?$/s,
    'Which words in that provision $1?');
}

// Reconstruct the same session on counsel's and observers' devices. Only
// submitted answers affect the clock. No peer supplies prompts or timings.
export function runMoot({ packet, record }, { docket, format, advocate, reserve = 3, turn = 0, inputs = [] }) {
  if (!packet || packet.docket !== docket || !['short', 'round', 'full', 'branch'].includes(format) ||
      !Number.isInteger(reserve) || reserve < 0 || reserve > 5 ||
      !Array.isArray(inputs) || inputs.length > MOOT_INPUTS) throw new Error('Invalid oral argument settings.');
  let recorded = null;
  if (format === 'branch') {
    if (record?.docket !== docket || record.date !== packet.date || !Number.isInteger(turn)) {
      throw new Error('Choose a recorded question from this case.');
    }
    recorded = mootQuestions(record).find(t => t.n === turn);
    const index = mootAdvocate(packet, recorded);
    if (index < 0 || (advocate !== undefined && advocate !== index)) {
      throw new Error('The question and counsel do not match.');
    }
    advocate = index;
  } else if (turn !== 0 && turn !== null) {
    throw new Error('A briefs session cannot start from a recorded question.');
  }
  if (!(Number.isInteger(advocate) || (format === 'full' && advocate === 'all'))) {
    throw new Error('Choose counsel from this case.');
  }
  const state = window.Hearing.begin(packet, { format, advocate, reserve, recorded });
  for (const input of inputs) {
    if (!state.step) break;
    const { answer, pass = false, yieldTime = false } = input || {};
    if (typeof answer !== 'string' || answer.length > MOOT_CHARS || typeof pass !== 'boolean' ||
        typeof yieldTime !== 'boolean' || pass === Boolean(answer.trim())) {
      throw new Error('Invalid submission to the lectern.');
    }
    window.Hearing.submit(state, packet, answer, { pass, yieldTime: yieldTime && state.step.phase === 'open' });
  }
  return state;
}
