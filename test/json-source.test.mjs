import test from 'node:test';
import assert from 'node:assert/strict';
import { fromJSON, toJSON } from '../dist/json.js';

test('JSON nested values and Unicode round-trip', () => {
  const value = { name: 'Neo 🌱', enabled: true, data: [1, null, { x: 2 }] };
  assert.deepEqual(fromJSON(toJSON(value)), value);
});
test('JSON formatting and scalars', () => {
  assert.equal(toJSON({ x: 1 }, 0), '{"x":1}');
  assert.equal(toJSON({ x: 1 }), '{\n  "x": 1\n}');
  for (const value of [null, true, 42, 'hello']) assert.equal(fromJSON(toJSON(value)), value);
});
test('JSON rejects malformed input and unsupported roots', () => {
  assert.throws(() => fromJSON('{'), SyntaxError);
  assert.throws(() => fromJSON(123), TypeError);
  assert.throws(() => toJSON(undefined), TypeError);
  assert.throws(() => toJSON(1n), TypeError);
  const cycle = {}; cycle.self = cycle;
  assert.throws(() => toJSON(cycle), TypeError);
});
