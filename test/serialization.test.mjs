import test from 'node:test';
import assert from 'node:assert/strict';
import neo, { toJSON, fromJSON, toTOML, fromTOML, toYAML, fromYAML } from '../dist/index.js';

const data = { name: 'Neo', enabled: true, port: 8080, tags: ['a', 'b'], server: { host: 'localhost' } };
const codecs = [['JSON', toJSON, fromJSON], ['YAML', toYAML, fromYAML], ['TOML', toTOML, fromTOML]];
for (const [format, encode, decode] of codecs) {
  test(`${format} round-trip`, () => {
    const result = decode(encode(data));
    // TOML may use special object prototypes; compare data rather than prototypes.
    assert.deepEqual(JSON.parse(JSON.stringify(result)), data);
  });
  test(`${format} rejects non-string input`, () => assert.throws(() => decode(123), TypeError));
}
test('YAML reads native syntax and rejects malformed/duplicate documents', () => {
  assert.deepEqual(fromYAML('name: Neo\nitems:\n  - a\n  - b\n'), { name: 'Neo', items: ['a', 'b'] });
  assert.throws(() => fromYAML('x: [1, 2'));
  assert.throws(() => fromYAML('x: 1\nx: 2\n'));
});
test('TOML reads native syntax and rejects invalid input', () => {
  assert.equal(fromTOML('[server]\nport = 8080\n').server.port, 8080);
  assert.throws(() => fromTOML('x = [1,'));
  assert.throws(() => toTOML([1, 2]), TypeError);
  assert.throws(() => toTOML({ nested: { missing: null } }), TypeError);
  const cycle = {}; cycle.self = cycle;
  assert.throws(() => toTOML(cycle), TypeError);
});
test('default namespace exposes all six functions', () => {
  for (const [, encode, decode] of codecs) {
    assert.ok(Object.values(neo).includes(encode));
    assert.ok(Object.values(neo).includes(decode));
  }
  assert.ok(Object.isFrozen(neo));
});
