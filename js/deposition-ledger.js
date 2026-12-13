// The deposition learning ledger: every call a character made at the conference
// table, rebuilt into readable Markdown from the file data (the ledger itself
// stores only ids, so it stays small on the server). Pure: no DOM.

import { DEPOSITIONS, OBJECTIONS, DEPOSITION_RULES } from './data/deposition.js';
import { ruleNote } from './deposition.js';

const label = (key) => (key && OBJECTIONS[key] ? OBJECTIONS[key].label : 'No objection');
const seconds = (ms) => (ms > 0 ? ` (called in ${Math.round(ms / 1000)} s)` : '');

// What one ledger line was about, resolved against the file.
export function describeEntry(entry) {
  const file = DEPOSITIONS[entry.file];
  if (!file) return null;
  const rules = DEPOSITION_RULES[entry.jurisdiction] || DEPOSITION_RULES.federal;
  if (entry.mode === 'defend') {
    const turn = file.defend.turns[entry.turn];
    if (!turn) return null;
    const outcome = { correct: 'Correct objection.', wrong: 'Objection without a good ground.', missed: 'Missed: the defect was waived.', clean: 'Rightly let through.' }[entry.result] || entry.result;
    return {
      heading: `Q${entry.turn + 1}. ${turn.q}`,
      yours: entry.call==='timeout'?'Time expired':label(entry.call === 'none' ? null : entry.call), right: label(entry.right), outcome, result: entry.result,
      why: turn.why, rule: ruleNote(rules, entry.right, { wrong: entry.result === 'wrong'&&!entry.right, cite: turn.cite }), ms: entry.ms,
    };
  }
  const topic = file.take.topics[entry.turn];
  const option = topic?.options[entry.option];
  if (!topic || !option) return null;
  const outcome = {
    clean: 'Clean question; the witness answered.', drawn: `Drew: ${label(entry.right)}.`,
    withdrawn: 'Withdrawn and rephrased.', pressed: 'Pressed on; the answer is on the record subject to the objection.', refused: 'Insisted; the instruction not to answer stood.',
  }[entry.result] || entry.result;
  return {
    heading: `${topic.topic}: “${option.text}”`,
    yours: entry.call === 'ask' ? 'You asked it' : entry.call === 'withdraw' ? 'You withdrew' : 'You pressed on', right: entry.right ? label(entry.right) : 'Nothing to object to', outcome, result: entry.result,
    why: entry.result === 'clean' ? '' : option.why || '', rule: entry.right ? ruleNote(rules, entry.right) : '', ms: entry.ms,
  };
}

// Ledger lines grouped into runs: a new run starts when the file, side or rules
// change, or when the turn counter goes back to the start.
export function ledgerRuns(player) {
  const runs = [];
  let prev = null;
  for (const entry of player.depositionLedger || []) {
    const fresh = !prev || prev.run!==entry.run || prev.file !== entry.file || prev.mode !== entry.mode || prev.jurisdiction !== entry.jurisdiction
      || entry.turn < prev.turn || (entry.mode === 'defend' && entry.turn === prev.turn);
    if (fresh) runs.push({run:entry.run, file: entry.file, mode: entry.mode, jurisdiction: entry.jurisdiction, at: entry.at, entries: [] });
    runs.at(-1).entries.push(entry);
    prev = entry;
  }
  return runs;
}

// Where the misses pile up: per objection ground, how often it was caught,
// missed, or called without a basis (defending), and drawn (taking).
export function ledgerSummary(player) {
  const entries = player.depositionLedger || [];
  const grounds = Object.fromEntries(Object.keys(OBJECTIONS).map((key) => [key, { key, label: OBJECTIONS[key].short, caught: 0, missed: 0, wrong: 0, drawn: 0 }]));
  let caught = 0, missed = 0, wrong = 0, passed = 0, asked = 0, drawn = 0;
  for (const entry of entries) {
    if (entry.mode === 'defend') {
      if (entry.result === 'correct') { caught += 1; grounds[entry.right].caught += 1; }
      else if (entry.result === 'missed') { missed += 1; if (grounds[entry.right]) grounds[entry.right].missed += 1; }
      else if (entry.result === 'wrong') { wrong += 1; if (grounds[entry.right||entry.call]) grounds[entry.right||entry.call].wrong += 1; }
      else if (entry.result === 'clean') passed += 1;
    } else if (entry.call === 'ask') {
      if (entry.result === 'drawn') { drawn += 1; if (grounds[entry.right]) grounds[entry.right].drawn += 1; }
      else asked += 1;
    }
  }
  const calls = caught + missed + wrong + passed;
  const weakest = Object.values(grounds).map((g) => ({ ...g, trouble: g.missed + g.wrong + g.drawn })).filter((g) => g.trouble > 0).sort((a, b) => b.trouble - a.trouble || a.caught - b.caught)[0] || null;
  return { entries: entries.length, runs: ledgerRuns(player).length, calls, caught, missed, wrong, passed, asked, drawn, accuracy: calls ? Math.round(((caught + passed) / calls) * 100) : 0, grounds: Object.values(grounds), weakest };
}

export function buildDepositionLedger(player, now = 0) {
  const runs = ledgerRuns(player), summary = ledgerSummary(player);
  const date = new Date(now || 0).toISOString().slice(0, 10);
  const out = [`# LawScape deposition ledger — ${player.name}`, '',
    `${summary.entries} call${summary.entries === 1 ? '' : 's'} across ${summary.runs} run${summary.runs === 1 ? '' : 's'} · exported ${date}`,
    'Unofficial educational practice from a fictional firm, not legal advice. Every line shows the question, your call, the call that fit, and the rule it rests on.', ''];
  if (summary.calls || summary.asked || summary.drawn) {
    out.push('## What to study', '');
    if (summary.calls) out.push(`- Defending: ${summary.caught} caught, ${summary.missed} missed, ${summary.wrong} without a good ground, ${summary.passed} rightly let through (${summary.accuracy}% right).`);
    if (summary.asked || summary.drawn) out.push(`- Taking: ${summary.asked} clean question${summary.asked === 1 ? '' : 's'}, ${summary.drawn} that drew an objection.`);
    for (const g of summary.grounds.filter((item) => item.caught + item.missed + item.wrong + item.drawn > 0)) out.push(`- ${OBJECTIONS[g.key].label}: caught ${g.caught}, missed ${g.missed}, called without basis ${g.wrong}, drawn when taking ${g.drawn}.`);
    if (summary.weakest) out.push('', `**Work on:** ${OBJECTIONS[summary.weakest.key].label}. ${OBJECTIONS[summary.weakest.key].note}`);
    out.push('');
  }
  runs.forEach((run, i) => {
    const file = DEPOSITIONS[run.file];
    const rules = DEPOSITION_RULES[run.jurisdiction] || DEPOSITION_RULES.federal;
    out.push(`## Run ${i + 1} — ${file?.caption || run.file} · ${run.mode === 'defend' ? 'defending' : 'taking'} · ${rules.label} · ${new Date(run.at || 0).toISOString().slice(0, 10)}`, '');
    const groups=reviewGroups(run);
    out.push('### Objections to review','');
    if(!groups.length)out.push('No objections to review.','');
    for(const group of groups){
      out.push('#### '+group.title+' · '+group.items.length,'');
      for(const d of group.items)out.push('**'+d.heading+'**','- Your call — '+d.yours,'- Expected — '+d.expected,'- '+d.why,'- '+d.rule,'');
    }
    out.push('### All questions','');
    for (const entry of run.entries) {
      const d = describeEntry(entry);
      if (!d) continue;
      out.push(`**${d.heading}**  `, `Your call: ${d.yours}${seconds(d.ms)}  `, `Right call: ${d.right}  `, `${d.outcome}`);
      if (d.why) out.push('', `> ${d.why}`);
      if (d.rule) out.push('', `> ${d.rule}`);
      out.push('');
    }
  });
  return out.join('\n').replace(/\n{3,}/g, '\n\n');
}

export function reviewGroups(run){
  const byType=new Map();
  for(const e of run.entries){
    if(!['wrong','missed','drawn'].includes(e.result))continue;
    const item=describeEntry(e);
    if(!item)continue;
    const question=DEPOSITIONS[e.file].defend.turns[e.turn];
    const defect=e.mode==='defend'&&e.right==='form'?question?.ground||e.right:e.right;
    const kind=e.mode==='take'?'Objection drawn':e.result==='missed'?'Missed':e.right?'Wrong ground':'Unnecessary objection';
    const title=kind+(defect?' · '+OBJECTIONS[defect].short:'');
    if(!byType.has(title))byType.set(title,[]);
    byType.get(title).push({...item,turn:e.turn,expected:e.right?item.right+'.':'Let the witness answer.'});
  }
  return [...byType].map(([title,items])=>({title,items}));
}
