import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, month, slot, startMonth, typical } from './calendar.ts';
test('months line up with weekdays, leap days and year ends', () => {
  const dec = month('2026-12-30', 0), jan = month('2026-12-30', 1), feb = month('2026-12-30', 14);
  assert.equal(dec.title, 'December 2026'); assert.deepEqual(dec.days, ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null]);
  assert.equal(month('2026-12-01', 0).days.indexOf('2026-12-01'), 2); assert.equal(startMonth('2026-12-30'), 1); assert.equal(startMonth('2026-12-24'), 0);
  assert.equal(jan.title, 'January 2027'); assert.equal(jan.days.indexOf('2027-01-01'), 5);
  assert.ok(feb.days.includes('2028-02-29')); assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});
test('every date has a slot', () => { assert.equal(slot('2027-01-01'), 0); assert.equal(slot('2028-02-29'), 59); assert.equal(slot('2027-03-01'), 60); assert.equal(slot('2027-12-31'), 365); });
test('typical days count snow and bluebird from past years, wrapping over new year', () => {
  const time: string[] = []; for (let d = '2020-01-01'; d <= '2023-12-31'; d = addDays(d, 1)) time.push(d);
  const jan = time.map((t) => t.slice(5, 7) === '01'), h = { time, temperature_2m_max: jan.map((j) => (j ? 25 : 70)), temperature_2m_min: jan.map((j) => (j ? 15 : 40)), precipitation_sum: jan.map((j) => (j ? 0.5 : 0)), snowfall_sum: jan.map((j) => (j ? 3.5 : 0)), cloud_cover_mean: jan.map((j) => (j ? 90 : 5)), wind_gusts_10m_max: jan.map(() => 10) };
  const t = typical(h); assert.equal(t.length, 366); assert.deepEqual(t[slot('2027-01-15')], [100, 0, 100, 25, 15]); assert.deepEqual(t[slot('2027-07-15')], [0, 100, 0, 70, 40]);
  assert.ok(t[slot('2027-12-31')][0] > 40 && t[slot('2027-12-31')][0] < 55);
});
