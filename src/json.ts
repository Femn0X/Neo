/** Encode a value as JSON. Throws if the root has no JSON representation. */
export function toJSON(value: unknown, space: number | string = 2): string {
  const result = JSON.stringify(value, null, space);
  if (result === undefined) {
    throw new TypeError('The supplied value has no JSON representation.');
  }
  return result;
}

/** Decode JSON. The returned data is unvalidated. */
export function fromJSON(text: string): unknown {
  if (typeof text !== 'string') {
    throw new TypeError('JSON input must be a string.');
  }
  return JSON.parse(text) as unknown;
}
