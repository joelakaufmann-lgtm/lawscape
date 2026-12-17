import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

const root = join(import.meta.dirname, '../assets/mars/rehearsal');
const read = file => readFileSync(join(root, file), 'utf8');
function packet(file, key) {
  const script = read(file);
  const prefix = 'window.' + key + '=';
  assert.ok(script.startsWith(prefix) && script.endsWith(';\n'), file);
  assert.doesNotMatch(script, /<|javascript:|file:\/\/|\/Users\/|localhost|127\.0\.0\.1/i);
  return JSON.parse(script.slice(prefix.length, -2));
}
const cases = packet('cases.js', 'CASES');
const briefs = new Map(cases.map(({ docket }) => [docket, packet(`briefs/${docket}.js`, 'BRIEF_PACKET')]));
const recording = docket => packet(`recordings/${docket}.js`, 'RECORDING');
// No module loader, storage, network, or other LawScape globals required.
const Hearing = runInNewContext(read('exchange.js') + '\n' + read('hearing.js') + '\nHearing');

test('preargument practice excludes the target, companion cases, later material and absent seats', () => {
  assert.equal(briefs.size, 27);
  assert.equal(cases.filter(c => c.scheduled).length, 6);
  assert.deepEqual(readdirSync(join(root, 'briefs')).sort(), cases.map(c => c.docket + '.js').sort());
  assert.deepEqual(briefs.get('25-238').excluded, ['25-238', '25-566']);
  assert.throws(() => Hearing.begin(briefs.get('25-170'), { jid: 'scj-110' }), /bench/);
  for (const entry of cases) {
    const p = briefs.get(entry.docket);
    for (const key of Object.keys(entry)) assert.deepEqual(p[key], entry[key]);
    assert.ok(p.evidenceThrough <= p.cutoff && p.cutoff < p.date);
    assert.ok(p.dockets.every(d => p.excluded.includes(d)));
    assert.ok(p.filings.every(f => f.date <= p.evidenceThrough));
    assert.ok(!p.turns && !p.captions && !p.outcome);
    for (const seat of p.panel) {
      assert.ok(!p.nonparticipation.includes(seat.surname));
      assert.ok(seat.examples.every(e => e.date <= p.evidenceThrough && !p.excluded.includes(e.docket)));
    }
  }
});

test('every replay covers the full transcript and every practice question maps to counsel and a seat', () => {
  const files = [], clips = new Set();
  let questions = 0, turns = 0, captions = 0;
  for (const { docket, date, scheduled } of cases) {
    if (scheduled) continue;
    files.push(docket + '.js');
    const r = recording(docket), p = briefs.get(docket);
    assert.equal(r.date, date);
    assert.equal(r.docket, docket);
    assert.match(r.mp3, /^https:\/\/www\.supremecourt\.gov\//);
    assert.match(r.pdf, /^https:\/\/www\.supremecourt\.gov\//);
    let at = 0, cue = 0;
    for (const [index, t] of r.turns.entries()) {
      assert.equal(t.n, index + 1);
      assert.equal(t.start, at);
      assert.ok(t.page && t.line && t.pdf.startsWith(r.pdf + '#page='));
      const text = [];
      while (r.captions[cue]?.n === t.n) {
        const c = r.captions[cue++];
        assert.equal(c.start, at);
        assert.ok(c.end > at);
        at = c.end;
        text.push(c.text);
      }
      assert.equal(at, t.end);
      assert.equal(text.join(' '), t.text);
      if (!t.question) continue;
      questions++;
      const normalize = name => name.replace(/^Gen\. /, '');
      const advocate = p.advocates.findIndex(a => normalize(a.name) === normalize(t.advocate));
      const s = Hearing.begin(p, { format: 'branch', recorded: t, advocate });
      assert.equal(s.step.question, t.text);
      assert.ok(s.step.recorded && s.step.jid === t.jid);
      if (!t.clip) continue;
      const { file, sha256 } = t.clip;
      assert.equal(file, `25-246-${t.n}.mp3`);
      const mp3 = readFileSync(join(root, 'recordings', file));
      assert.equal(createHash('sha256').update(mp3).digest('hex'), sha256);
      files.push(file);
      clips.add(t.jid);
    }
    assert.equal(at, r.seconds);
    assert.equal(cue, r.captions.length);
    captions += cue;
    turns += r.turns.length;
  }
  assert.deepEqual([turns, captions, questions, clips.size], [7996, 29440, 2002, 9]);
  assert.deepEqual(readdirSync(join(root, 'recordings')).sort(), files.sort());
});

test('Jouppi starts at the printed question, then branches and rewinds without supplying the real answer', () => {
  const p = briefs.get('25-246'), r = recording(p.docket);
  const t = r.turns[459];
  assert.deepEqual([t.speaker, t.page, t.line, t.amicus], ['CHIEF JUSTICE ROBERTS', 129, 9, true]);
  assert.ok(t.clip.end < r.turns[460].start);
  const s = Hearing.begin(p, { format: 'branch', advocate: 2, recorded: t });
  assert.equal(s.step.advocate, t.advocate);
  Hearing.submit(s, p, 'The record is complete.');
  assert.equal(s.history[0].target, 'legal');
  assert.ok(s.step.follow && !s.step.recorded);
  const follow = s.step.question;
  assert.equal(Hearing.rewind(s, 0), 'The record is complete.');
  Hearing.submit(s, p, 'Additional evidence is necessary.');
  assert.equal(s.history[0].target, 'fact');
  assert.notEqual(s.step.question, follow);
  assert.ok(!JSON.stringify(s).includes(r.turns[460].text));
});

test('full sessions handle passes, counsel changes, individual rounds and reserved rebuttal', () => {
  for (const p of briefs.values()) {
    const s = Hearing.begin(p, { format: 'full', advocate: 'all', reserve: 5 });
    const openings = [], round = [];
    while (s.step) {
      assert.ok(s.history.length < 100, p.docket);
      const { phase, advocate, jid } = s.step;
      if (phase === 'opening') openings.push(advocate);
      if (phase === 'round') round.push(jid);
      Hearing.submit(s, p, '', { pass: true, yieldTime: phase === 'open' });
    }
    assert.deepEqual(openings, p.advocates.map(a => a.name));
    assert.deepEqual(round, p.advocates.flatMap(() => p.panel.map(seat => seat.jid)));
    assert.equal(s.history.at(-1).phase, 'rebuttal');
    assert.equal(s.history.at(-1).remaining, s.reserve);
  }
});
