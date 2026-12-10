import test from 'node:test';
import assert from 'node:assert/strict';
import { DC_LABELS, DC_FOOTER, DC_TECH_LINES, STREET_SIGNS } from '../js/data/datacenter.js';

test('the data center tour covers the machines, the air, the power and the judge, without naming a model', () => {
  for (const key of ['welcome', 'gpu', 'gpupod', 'storage', 'network', 'coldaisle', 'hotaisle', 'crac', 'pdu', 'ups', 'fibre', 'water', 'inference', 'holmes', 'console', 'redundancy', 'fire']) {
    const label = DC_LABELS[key];
    assert.ok(label, key);
    assert.ok(label.short.length <= 10, `${key} short plate`);
    assert.ok(label.title.length > 3);
    assert.ok(label.text.length >= 1 && label.text.every((para) => para.length > 40), `${key} paragraphs`);
  }
  const judge = DC_LABELS.holmes.text.join(' ');
  assert.match(judge, /reached over the network/i);
  assert.match(judge, /not in this room/i);
  assert.doesNotMatch(judge, /opus|sonnet|haiku|claude-/i);
  assert.ok(DC_TECH_LINES.length >= 5 && new Set(DC_TECH_LINES).size === DC_TECH_LINES.length);
  assert.ok(DC_FOOTER.length > 10);
  assert.equal(STREET_SIGNS.park, undefined, 'the park sign is gone');
  assert.ok(STREET_SIGNS.lake.title && STREET_SIGNS.lake.text.length >= 2);
});
