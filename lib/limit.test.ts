import { test } from 'node:test';
import assert from 'node:assert/strict';
import { visitor } from './limit.ts';
test('one home is one visitor', () => {
  assert.equal(visitor('203.0.113.7'), '203.0.113.7'); assert.equal(visitor('::ffff:203.0.113.7'), '203.0.113.7');
  assert.equal(visitor('2001:db8:1:2:aaaa::1'), visitor('2001:0db8:0001:0002:bbbb:1:2:3'));
  assert.notEqual(visitor('2001:db8:1:2::1'), visitor('2001:db8:1:3::1'));
});
