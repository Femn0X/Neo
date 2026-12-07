import TOML from '@iarna/toml';

/** Encode a plain object as a TOML document. TOML has no root scalar or array. */
export function toTOML(value: unknown): string {
  if (typeof value !== 'object' || value === null || Array.isArray(value) ||
      (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null)) {
    throw new TypeError('TOML requires a plain object at the document root.');
  }
  // TOML has no null or undefined. Avoid silent data loss on conversion.
  const ancestors = new Set<object>();
  function validate(item: unknown): void {
    if (item === null || item === undefined || typeof item === 'function' || typeof item === 'symbol') {
      throw new TypeError('TOML cannot represent null, undefined, functions or symbols.');
    }
    if (typeof item !== 'object' || item instanceof Date) return;
    if (ancestors.has(item)) throw new TypeError('TOML cannot represent circular references.');
    const proto: unknown = Object.getPrototypeOf(item);
    if (!Array.isArray(item) && proto !== Object.prototype && proto !== null) {
      throw new TypeError('TOML objects must be plain objects or dates.');
    }
    ancestors.add(item);
    try {
      for (const child of Array.isArray(item) ? item : Object.values(item)) validate(child);
    } finally {
      ancestors.delete(item);
    }
  }
  validate(value);
  return TOML.stringify(value as Parameters<typeof TOML.stringify>[0]);
}

/** Decode a TOML document. Dates and large integers follow library semantics. */
export function fromTOML(text: string): unknown {
  if (typeof text !== 'string') {
    throw new TypeError('TOML input must be a string.');
  }
  return TOML.parse(text);
}
