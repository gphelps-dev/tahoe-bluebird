import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answers, schema } from './answers.ts';
import { PLACES } from './places.ts';
import type { RoadRestrictions } from './roads.ts';
const now = Date.parse('2026-12-31T05:35:00Z'), r = (lo: number, mid: number, hi: number) => ({ lo, mid, hi });
const make = (snow: ReturnType<typeof r>, roads: unknown = null, liveRoads: RoadRestrictions = {}) => ({ at: '2026-12-31T05:10:00.000Z', ground: [], alerts: [], roads, liveRoads, places: PLACES.map((p) => ({ snow7: p.id === 'kirkwood' ? r(snow.lo * 2, snow.mid * 2, snow.hi * 2) : snow, days: [{ date: '2027-01-10', pBluebird: 0.24 }] })) }) as never;
test('answers stand alone: place, range and time', () => {
  const a = answers(make(r(20, 40, 70)), 'northstar', now);
  assert.match(a[0].a, /^Northstar is forecast to get 20–70 inches .* about 40\. Forecast updated December 30, 2026 at 9:10 PM Pacific\.$/);
  assert.match(a[4].a, /^Kirkwood leads/); assert.match(a[3].a, /No day in the next two weeks/);
});
test('missing roads and dry weeks are said plainly', () => {
  const a = answers(make(r(0, 0, 0)), 'northstar', now);
  assert.match(a[0].a, /^No measurable snow/); assert.match(a[4].a, /^None of the resorts/); assert.match(a[1].a, /not available right now/);
  assert.match(answers(make(r(0, 0, 0)), 'mt-rose', now)[1].a, /nvroads/);
});
test('structured data repeats the visible answers', () => {
  const s = make(r(1, 2, 3)), qa = answers(s, 'reno', now), g = schema(s, 'reno', qa)['@graph'] as Record<string, any>[];
  assert.deepEqual(g[1].mainEntity.map((x: any) => x.acceptedAnswer.text), qa.map((x) => x.a)); assert.equal(g[1].url, 'https://tahoebluebird.com/reno'); assert.equal(g.length, 3);
});
test('every closure on the route is listed', () => {
  const n = (where: string) => ({ level: 'closed', what: 'Closed', where, why: '' }), road = { id: '88', name: 'Hwy 88', at: new Date(now).toISOString(), level: 'closed', notices: [n('At Peddler Hill Summit'), n('Silver Lake to Kirkwood'), n('Kirkwood to Picketts junction')] };
  assert.match(answers(make(r(1, 2, 3), [road]), 'kirkwood', now)[1].a, /Hwy\s88: closed at Peddler Hill Summit; closed from Silver Lake to Kirkwood; closed from Kirkwood to Picketts junction\. Check/);
  assert.match(answers(make(r(1, 2, 3), [{ ...road, id: '80', name: 'I-80' }]), 'northstar', now)[1].a, /no current report/);
});
test('road answers distinguish live closures from unavailable detail', () => {
  const a = answers(make(r(1, 2, 3), null, { '50': [{ level: 'closed', dir: 'east' }] }), 'heavenly', now);
  assert.match(a[1].a, /As of December 30, 2026 at 9:35 PM Pacific, Caltrans reports: US-50: live feed: closure reported \(detailed report unavailable\)/);
});
