import test from 'node:test';
import assert from 'node:assert/strict';
import * as DC from '../js/data/datacenter.js';
const { DC_LABELS, DC_FOOTER, DC_TECH_LINES } = DC;

test('the data center tour covers the machines, the air, the power and the judge, without naming a model', () => {
  for (const key of ['welcome', 'gpu', 'gpupod', 'storage', 'network', 'coldaisle', 'hotaisle', 'crac', 'pdu', 'ups', 'fibre', 'water', 'inference', 'justices', 'console', 'redundancy', 'fire']) {
    const label = DC_LABELS[key];
    assert.ok(label, key);
    assert.ok(label.short.length <= 10, `${key} short plate`);
    assert.ok(label.title.length > 3);
    assert.ok(label.text.length >= 1 && label.text.every((para) => para.length > 40), `${key} paragraphs`);
  }
  const judge = DC_LABELS.justices.text.join(' ');
  assert.match(judge, /reached over the network/i);
  assert.match(judge, /not in this room/i);
  assert.doesNotMatch(judge, /opus|sonnet|haiku|claude-/i);
  assert.ok(DC_TECH_LINES.length >= 5 && new Set(DC_TECH_LINES).size === DC_TECH_LINES.length);
  assert.ok(DC_FOOTER.length > 10);
  assert.equal(DC.STREET_SIGNS, undefined, 'the park and lake signs are gone');
});
