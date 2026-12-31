import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkReports, claim } from './check.ts';
import { parseFeed } from './sources.ts';
const now = Date.parse('2026-12-31T05:00:00Z');
const g = (visMi: number | null, gustMph: number | null, mins = 10, text = '') => ({ station: 'K' + visMi + gustMph, name: 'Truckee Airport', ft: 5900, time: new Date(now - mins * 6e4).toISOString(), visMi, gustMph, windMph: null, tempF: 30, text });
const al = (event: string, starts: string | null = null) => [{ event, headline: '', ends: null, starts, severity: '', instruction: null, zones: ['CAZ072'] }];
const h = (title: string, hrs = 1) => ({ source: 'Paper', title, url: 'https://x.test/a', at: new Date(now - hrs * 3600e3).toISOString() });
const run = (o: object) => checkReports({ ground: [g(1, 20), g(1.25, 15)], alerts: [], place: 'at Northstar', news: null, now, ...o });
test('a blizzard warning is held to the official definition', () => {
  assert.equal(run({ alerts: al('Blizzard Warning') })[0].result, 'conflict');
  assert.equal(run({ alerts: al('Blizzard Warning'), ground: [g(0.2, 40)] })[0].result, 'match');
  assert.equal(run({ alerts: al('Blizzard Warning'), ground: [g(1, 50), g(2, 10)] })[0].result, 'unknown');
  assert.equal(run({ alerts: al('Blizzard Warning'), ground: [g(1, 20, 300), g(1, 20, 300)] })[0].result, 'unknown');
  assert.equal(run({ alerts: al('Blizzard Warning', '2027-01-01T00:00:00Z') }).length, 0);
});
test('conflicts are caught the other way round too', () => {
  assert.equal(run({ ground: [g(0.1, 40)] })[0].says, 'No blizzard warning');
  assert.equal(run({ ground: [g(0.1, 40)], alerts: al('Blizzard Warning'), news: [h('Blizzard ends in Tahoe')] }).at(-1)!.result, 'conflict');
});
test('headlines count only when they claim something about now', () => {
  assert.equal(claim('Whiteout conditions close I-80 over Donner Summit'), 'severe');
  assert.equal(claim('Blizzard warning lifted for Lake Tahoe'), 'calm');
  assert.equal(claim('Blizzard: crews cleared 40 cars from I-80'), 'severe');
  assert.equal(claim('The blizzard is over at Lake Tahoe'), 'calm');
  assert.equal(claim('Blizzard could hit Tahoe this weekend'), null);
  assert.equal(claim('Three fireworks shows at Stateline'), null);
  assert.equal(run({ news: [h('Whiteout closes I-80')] })[0].result, 'conflict');
  assert.equal(run({ news: [h('Whiteout closes I-80', 20)] })[0].who, 'Local news');
});
test('model gusts are compared with the strongest measured gust', () => {
  const b = (gust: number) => ({ time: '', snow: 1, rain: 0, gust, temp: 20, freezing: 4000 });
  assert.equal(run({ block: b(45) })[0].result, 'conflict'); assert.equal(run({ block: b(25) })[0].result, 'match');
});
test('feeds are read as plain text with safe links', () => {
  const item = (t: string, l: string) => `<item><title>${t}</title><link>${l}</link><pubDate>Wed, 30 Dec 2026 18:37:25 +0000</pubDate></item>`;
  const r = parseFeed(item('<![CDATA[Snow &amp; wind at Tahoe&#8217;s crest]]>', 'https://a.test/1') + item('Bad', 'javascript:alert(1)'), 'P');
  assert.deepEqual(r.map((x) => x.title), ['Snow & wind at Tahoe’s crest']);
  assert.equal(parseFeed(item('Storm hits Modesto', 'https://a.test/1'), 'P', true).length, 0);
});
test('silence from the news is neither agreement nor a conflict, even during a whiteout', () => {
  for (const ground of [[g(10, 10)], [g(0.1, 40)]]) {
    assert.equal(run({ ground, news: [h('Three fireworks shows at Stateline')] }).find((x) => x.who === 'Local news')?.result, 'none');
  }
});
