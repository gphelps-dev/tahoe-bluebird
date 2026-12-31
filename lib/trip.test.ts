import { test } from 'node:test';
import assert from 'node:assert/strict';
import { outlook } from './trip.ts';
const r = (lo: number, mid: number, hi: number) => ({ lo, mid, hi });
const p = { days: [{ date: '2027-01-01', snow: r(8, 12, 19), pSnow1: 0.95, pSnow6: 0.8, gust: null, low: r(15, 19, 22) }], usual: Array.from({ length: 366 }, () => [25, 17, 31, 33, 19] as [number, number, number, number, number]) };
test('a day in range uses the forecast, a later one is typical, and missing data says nothing', () => {
  const f = outlook(p, '2027-01-01')!; assert.equal(f.kind, 'forecast'); assert.equal(f.say, 'Snow likely'); assert.equal(f.detail, '8–19 in of snow, low near 19°.');
  const t = outlook(p, '2027-03-01')!; assert.equal(t.kind, 'typical'); assert.equal(t.odds, 0.25);
  assert.equal(outlook({ ...p, usual: null }, '2027-03-01'), null); assert.equal(outlook(undefined, '2027-01-01'), null);
});
