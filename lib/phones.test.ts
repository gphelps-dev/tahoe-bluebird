import test from 'node:test';
import assert from 'node:assert/strict';
import { PATROL, phonesFor } from './phones.ts';
import { PLACES } from './places.ts';
test('every resort has its ski patrol, every place has the right police, and what is shown is what is dialled', () => {
  for (const p of PLACES) { if (p.kind === 'resort') assert.ok(PATROL[p.id]?.length, p.id); assert.ok(phonesFor(p.id).some((x) => /CHP|Nevada/.test(x.name)), p.id); }
  for (const x of [...PLACES.flatMap((p) => phonesFor(p.id)), ...phonesFor()]) { assert.match(x.dial, /^(\+1\d{10}(,280)?|\*647)$/); if (x.dial[0] === '+') assert.equal(x.dial.slice(2, 12), x.show.replace(/\D/g, '')); }
  assert.equal(phonesFor('northstar')[1].dial, '+15305639200'); assert.equal(phonesFor('reno')[0].dial, '*647');
});
