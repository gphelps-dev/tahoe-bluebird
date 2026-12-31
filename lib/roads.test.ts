import { test } from 'node:test';
import assert from 'node:assert/strict';
import { current, DRIVES, facing, parseRoad, placeOf, reportTime, roadSummary, ROUTES, type Road } from './roads.ts';
import { PLACES } from './places.ts';
const page = (h: string, ...ps: string[]) => `<p><em>This highway information is the latest reported as of Wednesday, December 30th, 2026 at 09:29 PM.</em></p><h3>${h}</h3>${ps.map((p) => `<p>\n${p}\n</p>`).join('')}<hr />`;
const R2 = 'Chains are required on all vehicles except 4-wheel-drive vehicles with snow \ntires on all 4 wheels from ', now = Date.parse('2026-12-31T05:35:00Z');
test('closures come first and keep their place and reason', () => {
  const r = parseRoad(page('SR 88', R2 + 'Dew Drop (Amador Co) to Picketts Jct (Alpine Co)', '<strong>[IN THE SIERRA NEVADA]</strong><br />Is closed from 2 mi east of Kirkwood to 5 mi west of Picketts Jct \n/Carson Pass/ (Alpine Co) - Due to avalanche control - Motorists are advised to use an alternate route'), '88', 'CA-88')!;
  assert.equal(r.level, 'closed'); assert.equal(r.notices[0].where, '2 mi east of Kirkwood to 5 mi west of Picketts junction (Carson Pass)'); assert.equal(r.notices[0].why, 'due to avalanche control');
  assert.equal(r.notices[1].what, 'Chains, or 4WD with snow tires');
});
test('truck rules are left out, both directions are shown once, other counties are dropped', () => {
  const r = parseRoad(page('I 80', '**For Eastbound Traffic: ' + R2 + '2.1 mi east of Baxter (Placer Co) to the Nevada State Line', 'Eastbound trucks are being screened at Applegate (Placer Co)', '**For Westbound Traffic: ' + R2 + 'the Nevada State Line to 2.1 mi east of Baxter (Placer Co)', 'Is closed at Vallejo (Solano Co)'), '80', 'I-80')!;
  assert.equal(r.notices.length, 1); assert.equal(r.level, 'chains');
  assert.equal(parseRoad(page('SR 89', 'Is closed northbound to all tractor-semitrailer combinations at Sierraville (Sierra Co) - Due to snow'), '89', 'CA-89')!.level, 'clear');
});
test('a closed lane is not a closed road, and all chain levels are told apart', () => {
  const one = (t: string) => parseRoad(page('US 50', t), '50', 'US-50')!.notices[0];
  assert.equal(one('The right lane is closed at Meyers (El Dorado Co)').level, 'slow');
  assert.equal(one('Is closed to all traffic at Echo Summit (El Dorado Co)').level, 'closed');
  assert.equal(one('Chains are required on all vehicles - no exceptions - from Meyers (El Dorado Co)').what, 'Chains on every vehicle');
  assert.equal(one('Chains or snow tires are required from Meyers to Twin Bridges (El Dorado Co)').what, 'Chains or snow tires');
});
test('a missing, unreadable or old report is never shown as clear', () => {
  assert.equal(parseRoad('<html>Service down</html>', '50', 'US-50'), null);
  assert.equal(parseRoad(page('US 50'), '50', 'US-50'), null);
  const r = parseRoad(page('US 50', 'No traffic restrictions are reported for this area.'), '50', 'US-50') as Road;
  assert.equal(r.level, 'clear'); assert.equal(roadSummary('heavenly', [r], now), 'No restrictions reported on US-50');
  assert.equal(current([r], now + 3 * 3600e3)[1].road, null); assert.equal(roadSummary('heavenly', null, now), 'No report for US-50');
});
test('report times are Pacific, summer and winter', () => {
  assert.equal(reportTime('as of Wednesday, December 30th, 2026 at 09:29 PM'), '2026-12-31T05:29:00.000Z');
  assert.equal(reportTime('as of Thursday, July 1st, 2027 at 12:05 AM'), '2027-07-01T07:05:00.000Z');
});
test('every place has a route', () => { for (const p of PLACES) assert.ok(ROUTES[p.id], p.id); });
test('slashes inside place names survive, and camper-only wind notices are left out', () => {
  assert.equal(parseRoad(page('SR 89', R2 + 'Prosser Dam Rd /in Truckee/ (Nevada Co) to the Sierra/Plumas Co Line'), '89', 'CA-89')!.notices[0].where, 'Prosser Dam Rd (in Truckee) to the Sierra/Plumas Co Line');
  assert.equal(parseRoad(page('I 80', 'A high wind advisory is in effect from X to Y - Travel is not recommended for campers, trailers, or permit loads'), '80', 'I-80')!.level, 'clear');
});
test('direction: one-way notices are kept apart, both-way notices apply to everyone', () => {
  const r = parseRoad(page('I 80', '**For Westbound Traffic: Is closed at Colfax (Placer Co)', '**For Eastbound Traffic: ' + R2 + 'Baxter (Placer Co) to Truckee (Nevada Co)', '**For Westbound Traffic: ' + R2 + 'Truckee (Nevada Co) to Baxter (Placer Co)', 'There is a dense fog advisory in effect at Vallejo (Solano Co)', 'Is closed at Winnemucca (Humboldt Co)'), '80', 'I-80')!;
  assert.deepEqual(facing('80', r.notices, 'tahoe').map((n) => n.level), ['chains']); assert.deepEqual(facing('80', r.notices, 'bay').map((n) => n.level), ['closed', 'chains']);
  assert.equal(placeOf(r.notices[0]), 'Westbound, at Colfax'); assert.deepEqual(r.low!.map((n) => n.where), ['At Vallejo']);
});
test('every drive reads weather from a real place', () => { for (const d of DRIVES) assert.ok(PLACES.some((p) => p.id === d.at), d.id); });
