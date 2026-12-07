import { parse, stringify } from 'yaml';

/** Encode a value as YAML using the library's YAML 1.2 defaults. */
export function toYAML(value: unknown): string {
  return stringify(value);
}

/** Decode a single YAML document with duplicate-key and alias checks. */
export function fromYAML(text: string): unknown {
  if (typeof text !== 'string') {
    throw new TypeError('YAML input must be a string.');
  }
  return parse(text, { uniqueKeys: true, maxAliasCount: 100 }) as unknown;
}
