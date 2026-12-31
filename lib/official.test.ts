import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRID, nextSnow, total } from './official.ts';
import { PLACES } from './places.ts';
test('official snowfall is added up by the hour, and a short forecast is missing, not zero', () => {
  const from = Date.parse('2026-12-31T00:00:00Z'), v = [{ validTime: '2026-12-30T18:00:00+00:00/PT12H', value: 50.8 }, { validTime: '2026-12-31T06:00:00+00:00/P1D', value: 101.6 }];
  assert.equal(total(v, from, 24)!.toFixed(2), '4.00'); assert.equal(total(v, from, 48), null); assert.equal(total([], from, 24), null);
});
test('disagreement is shown as a range', () => {
  assert.equal(nextSnow(26.2, 13.1), '13 to 26 in of snow'); assert.equal(nextSnow(5, null), 'about 5 in of snow'); assert.equal(nextSnow(0.2, 0), 'little or no snow'); assert.equal(nextSnow(null, null), null);
  for (const p of PLACES) assert.match(GRID[p.id], /^(REV|STO)\/\d+,\d+$/);
});
