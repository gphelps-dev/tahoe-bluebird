import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDays, fmtVis, localTo, nextBluebird, quantile, scenarios, snowRatio, weights, whiteout, type Member, type Skill, type ModelId } from './engine.ts';
const c = (mae: number, bias = 0) => ({ mae, bias, maeUnbiased: mae, n: 100 });
const row = { gfs: c(4, 3), ecmwf: c(2), icon: c(2), gem: c(4) };
const leads = { 1: row, 3: row, 5: row, 7: { gfs: c(4), ecmwf: c(2), gem: c(4) } };
const skill: Skill = { tmax: leads, tmin: leads, precip: leads };
const dates = Array.from({ length: 14 }, (_, i) => `2027-01-${String(i + 1).padStart(2, '0')}`);
const mk = (model: ModelId, p: (i: number) => number | null, o: Partial<{ cloud: number; gust: number | null; t: number }> = {}): Member => ({
  model, tmax: dates.map((_, i) => p(i) == null ? null : o.t ?? 30), tmin: dates.map((_, i) => p(i) == null ? null : 20), precip: dates.map((_, i) => p(i)), snowWater: dates.map((_, i) => p(i)),
  gust: dates.map(() => (o.gust === undefined ? 10 : o.gust)), cloud: dates.map(() => o.cloud ?? 5) });
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`);

test('better models get more weight and weights sum to 1', () => {
  const w = weights(skill, 'precip', 1, ['gfs', 'ecmwf', 'icon', 'gem']);
  near(w.ecmwf! / w.gfs!, 4); near(Object.values(w).reduce((a, b) => a + b, 0), 1);
});
test('a model without day-7 skill falls back to its nearest shorter lead', () => assert.ok(weights(skill, 'tmax', 7, ['icon', 'gem']).icon! > 0.7));
test('member count does not buy influence', () => {
  const d = buildDays(dates, [...Array(50).fill(0).map(() => mk('ecmwf', () => 1)), ...Array(5).fill(0).map(() => mk('icon', () => 0))], skill)[0];
  near(d.pWet, 0.5);
});
test('known temperature bias is removed', () => near(buildDays(dates, [mk('gfs', () => 0)], skill)[0].high.mid, 27));
test('bluebird needs dry, clear and calm', () => {
  near(buildDays(dates, [mk('ecmwf', () => 0)], skill)[0].pBluebird, 1);
  near(buildDays(dates, [mk('ecmwf', () => 0.5)], skill)[0].pBluebird, 0);
  near(buildDays(dates, [mk('ecmwf', () => 0, { cloud: 80 })], skill)[0].pBluebird, 0);
  near(buildDays(dates, [mk('ecmwf', () => 0, { gust: 50 })], skill)[0].pBluebird, 0);
});
test('models that stop early drop out rather than counting as dry', () => {
  const d = buildDays(dates, [mk('ecmwf', () => 1), mk('icon', (i) => (i < 8 ? 1 : null))], skill);
  assert.equal(d[10].runs, 1); near(d[10].pWet, 1);
});
test('snow ratio and quantiles', () => { near(snowRatio(35), 8); near(snowRatio(5), 16); near(quantile([[1, 1], [2, 1], [3, 1]], 0.5), 2); });
test('scenario shares sum to 1 and separate wet from dry', () => {
  const s = scenarios(dates, [...Array(20).fill(0).map(() => mk('ecmwf', () => 0)), ...Array(10).fill(0).map((_, k) => mk('gfs', (i) => (i === 8 ? 2 + k / 50 : 0.1)))]);
  near(s.reduce((a, x) => a + x.share, 0), 1); assert.equal(s.at(-1)!.snow > s[0].snow || s[0].snow > s.at(-1)!.snow, true);
});
const g = (visMi: number | null, minsAgo = 10) => ({ station: 'KTVL', name: 'South Lake Tahoe Airport', ft: 6255, time: new Date(1e12 - minsAgo * 6e4).toISOString(), visMi, gustMph: null, windMph: null, tempF: null, text: '' });
const bw = [{ event: 'Blizzard Warning', headline: '', ends: null, severity: '', instruction: null, zones: ['CAZ072'] }];
test('white-out verdict trusts sensors, never clears the ridges under a warning, never guesses', () => {
  assert.equal(whiteout([g(0.2)], [], 1e12).level, 'yes');
  assert.equal(whiteout([g(0.75)], bw, 1e12).level, 'ridges');
  assert.equal(whiteout([g(10)], [], 1e12).level, 'no');
  assert.equal(whiteout([g(10, 300)], [], 1e12).level, 'unknown');
  assert.match(whiteout([g(10)], null, 1e12).why, /could not be loaded/);
});
test('Reno uses its own sensor and warnings', () => {
  const r = localTo('reno', [g(0.2), { ...g(5), station: 'KRNO' }], bw);
  assert.deepEqual([r.ground.length, r.ground[0].station, r.alerts!.length], [1, 'KRNO', 0]);
  assert.equal(localTo('northstar', r.ground, bw).ground.length, 0);
});
test('safety: each place gets the warnings for its own zone, and missing warnings are never good news', () => {
  const west = [{ ...bw[0], zones: ['CAZ133', 'CAZ136'] }], slide = [{ ...bw[0], event: 'Avalanche Warning' }];
  for (const id of ['donner-pass', 'sugar-bowl', 'kirkwood', 'sierra', 'tahoe']) assert.equal(localTo(id, [], west).alerts!.length, 1, id);
  assert.equal(localTo('northstar', [], west).alerts!.length, 0); assert.equal(localTo('kirkwood', [], slide).alerts!.length, 1); assert.equal(localTo('reno', [], slide).alerts!.length, 0);
  assert.equal(whiteout([g(10)], null, 1e12).level, 'unknown');
});
test('visibility wording', () => { assert.equal(fmtVis(0.752), '¾ mile'); assert.equal(fmtVis(1.5), '1½ miles'); assert.equal(fmtVis(1), '1 mile'); assert.equal(fmtVis(10), '10 miles or more'); });
test('next bluebird falls back to best odds', () => {
  const d = buildDays(dates, [mk('ecmwf', () => 1)], skill); assert.equal(nextBluebird(d).likely, false);
});
