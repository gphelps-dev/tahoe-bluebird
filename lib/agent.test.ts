import { test } from 'node:test';
import assert from 'node:assert/strict';
import { callDates, lineUp } from './agent.ts';
const days = ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04'].map((date) => ({ date }));
test('the briefing covers four days in a row and shows any the model skipped', () => {
  assert.deepEqual(callDates(days, 21), ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']); assert.equal(callDates(days, 6)[0], '2026-12-30');
  const got = lineUp([{ when: 'Thursday', call: 'a' }, { when: 'Sat', call: 'c' }, { when: 'Sunday', call: 'd' }], callDates(days, 21));
  assert.deepEqual(got.map((c) => c.when), ['Thursday', 'Friday', 'Saturday', 'Sunday']); assert.deepEqual(got.map((c) => c.call), ['a', '', 'c', 'd']);
});
