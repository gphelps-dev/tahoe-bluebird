import test from 'node:test';
import assert from 'node:assert/strict';
import { CAMS, TOP, isCard, tooOld } from './cams.ts';
const fill = (n: number, f: (i: number) => number[]) => Uint8Array.from(Array.from({ length: n }, (_, i) => f(i)).flat());
test('the unavailable card is refused, a snowy road is not', () => {
  assert.equal(isCard(fill(1000, (i) => (i % 8 ? [255, 255, 255] : [0, 0, 128])), 3), true);
  assert.equal(isCard(fill(1000, (i) => (i % 20 ? [252, 252, 252] : [40, 42, 45])), 3), false); // bright snow, dark trees
  assert.equal(isCard(fill(1000, () => [12, 12, 14]), 3), false);
});
test('old or undated pictures are refused', () => { const now = Date.parse('2026-12-31T06:00:00Z'); assert.equal(tooOld(now - 60e3, now), false); assert.equal(tooOld(now - 16 * 60e3, now), true); assert.equal(tooOld(NaN, now), true); });
test('camera list has no repeats or gaps', () => { assert.equal(new Set(CAMS.map((c) => c.id)).size, CAMS.length); assert.ok(TOP.every(Boolean)); });
