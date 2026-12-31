import test from 'node:test';
import assert from 'node:assert/strict';
import { at, combineRestrictions, merge, nearest, pacific, parseCc, parseChp, parseLcs, plain, stretch } from './live.ts';
import { restrictionLevel } from './roads.ts';
const log = (id: string, type: string, loc: string, ll: string, time = 'Dec 30 2026  1:59PM') => `<Log ID = "${id}"><LogTime>"${time}"</LogTime><LogType>"${type}"</LogType><Location>"${loc}"</Location><LATLON>"${ll}"</LATLON></Log>`;
test('crashes on our roads are shown in plain words; other calls and other places are not', () => {
  const e = parseChp(log('1', '1182-Trfc Collision-No Inj', 'Wb Jwo Blue Canyon', '39273592:120717401') + log('2', 'SNOW Information', 'I80', '39316381:120442656') + log('3', '1183-Trfc Collision-Unkn Inj', 'I5 S / Q St', '38575800:121508368') + log('4', '1125-Traffic Hazard', 'X', '0:0') + log('5', 'SOMETHING-New', '123 Private Rd', '39323710:120220450'));
  assert.deepEqual(e.map((x) => x.id), ['1', '5']); assert.equal(e[0].where, 'Near I-80, westbound, just west of Blue Canyon'); assert.equal(e[0].at, '2026-12-30T21:59:00.000Z');
  assert.equal(e[1].title, 'Incident reported'); assert.equal(e[1].where, 'Near I-80'); // unknown kinds are shown, street addresses are not
});
test('shorthand', () => { assert.equal(plain('Sr28 / Dollar Hill Dr'), 'Hwy 28 at Dollar Hill Dr'); assert.equal(plain('Us50 E / SLY PARK RD Ofr'), 'US-50 eastbound at Sly Park Rd exit'); });
const no = { isCode1097: 'false' };
const lcs = (o: object, c: object = {}) => ({ lcs: { index: 'a', location: { travelFlowDirection: 'East / West', begin: { beginRoute: 'US-50', beginLocationName: 'Sly Park Rd', beginLatitude: '38.761353', beginLongitude: '-120.575758' }, end: { endLocationName: 'Meyers', endLatitude: '38.851013', endLongitude: '-120.022327' } }, closure: { facility: 'Conventional Hwy', typeOfClosure: 'Full', typeOfWork: '', lanesClosed: 'All', code1097: { isCode1097: 'true', code1097Timestamp: { code1097Epoch: '1798632000' } }, code1098: { isCode1098: 'false' }, code1022: { isCode1022: 'false' }, ...c }, ...o } });
test('only closures that have started and not ended count, and they follow the road', () => {
  const [e] = parseLcs([lcs({})]); assert.equal(e.title, 'US-50 closed'); assert.ok(e.path!.length > 20); assert.ok(nearest(e.p).d < 1);
  assert.equal(parseLcs([lcs({}, { code1097: no })]).length, 0); assert.equal(parseLcs([lcs({}, { code1098: { isCode1098: 'true' } })]).length, 0); assert.equal(parseLcs([lcs({}, { facility: 'Rest Area' })]).length, 0);
});
const sign = (route: string, status: string, dir: string, lat: number, lon: number, name = 'Sign') => ({ cc: { index: name + dir, location: { route, locationName: name, direction: dir, latitude: lat, longitude: lon }, statusData: { status, statusTimestamp: { statusDate: '2026-12-30', statusTime: '04:30:38' } } } });
test('facing closed signs become one stretch, a lone one stays a point, held traffic counts as closed', () => {
  const r = parseCc([sign('SR-89', 'RC', 'North', 38.951367, -120.085238, 'Emerald Bay'), sign('SR-89', 'RC', 'South', 38.975408, -120.100198, 'Bliss')]);
  assert.equal(r.events.length, 1); assert.ok(r.events[0].path); assert.equal(restrictionLevel(r.restrictions, '89'), 'closed');
  const one = parseCc([sign('SR-88', 'ROAD CLOSED', 'West', 38.7751, -119.9278)]); assert.equal(one.events.length, 1); assert.equal(one.events[0].path, undefined);
  assert.equal(restrictionLevel(parseCc([sign('US-50', 'HT', 'East', 38.7654, -120.3209)]).restrictions, '50'), 'closed');
  assert.equal(restrictionLevel(parseCc([sign('SR-89', 'ROAD CLOSED', 'East', 38.66055, -119.72635, 'Monitor Pass')]).restrictions, '89'), undefined);
  assert.equal(restrictionLevel(parseCc([sign('US-50', 'MAX', 'East', 38.7654, -120.3209)]).restrictions, '50'), undefined); // trucks only
});
test('a westbound hold does not override eastbound chain controls', () => {
  const { restrictions } = parseCc([sign('I-80', 'HT', 'West', 39.345, -120.35), sign('I-80', 'R2', 'East', 39.345, -120.35)]);
  assert.equal(restrictionLevel(restrictions, '80', 'tahoe'), 'chains');
  assert.equal(restrictionLevel(restrictions, '80', 'bay'), 'closed');
});
test('Caltrans closure reports keep the reported direction when combined with sign data', () => {
  const location = lcs({}).lcs.location, { restrictions } = parseCc([sign('US-50', 'R2', 'East', 38.7654, -120.3209)]);
  const one = combineRestrictions(parseLcs([lcs({ location: { ...location, travelFlowDirection: 'West' } })]), restrictions);
  assert.equal(restrictionLevel(one, '50', 'tahoe'), 'chains');
  assert.equal(restrictionLevel(one, '50', 'bay'), 'closed');
  const both = combineRestrictions(parseLcs([lcs({})]), restrictions);
  assert.equal(restrictionLevel(both, '50', 'tahoe'), 'closed');
  assert.equal(restrictionLevel(both, '50', 'bay'), 'closed');
});
test('one closure from two sources is listed once, worst first', () => {
  const l = parseLcs([lcs({})]), c = parseCc([sign('US-50', 'RC', 'East', 38.76135, -120.57574), sign('US-50', 'RC', 'West', 38.84954, -120.02548)]).events;
  const all = merge(l, c, parseChp(log('1', '1182-x', 'I80', '39323710:120220450'))); assert.deepEqual(all.map((e) => e.kind), ['closed', 'crash']);
});
test('every pair of points off our roads gives no stretch, and clock changes hold', () => { assert.equal(stretch('50', at(39.3, -120.9), at(39.2, -120.8)), null); assert.equal(new Date(pacific('2027-07-01', '00:05:00')).toISOString(), '2027-07-01T07:05:00.000Z'); });
