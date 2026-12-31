import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PLACES } from './places.ts';
import { preview } from './share.ts';
test('every page has its preview video, with a full address', () => {
  for (const id of [...PLACES.map((p) => p.id), 'driving']) { assert.ok(existsSync(`public/share/${id}.mp4`), id); assert.match(JSON.stringify(preview(id)), new RegExp(`https?://[^"]+/share/${id}\\.mp4`)); }
});
