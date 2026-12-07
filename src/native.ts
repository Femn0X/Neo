export type NeoValue = null | boolean | number | string | NeoValue[] | NeoObject;
export interface NeoObject { [key: string]: NeoValue }

/** Parse native NEO, rejecting duplicate keys and reporting source locations. */
export function parse(source: string): NeoObject {
  if (typeof source !== 'string') throw new TypeError('NEO input must be a string');
  let pos = 0;
  const word = /[A-Za-z_](?:[A-Za-z0-9_]|-(?!>))*/y;
  const number = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?(?![\w.])/y;
  const quoted = /"(?:[^"\\\r\n\x00-\x1f]|\\["\\/bfnrt]|\\u[0-9a-fA-F]{4})*"/y;
  const whitespace = /(?:\s+|#[^\n]*)+/y;
  function error(message: string): never {
    const lines = source.slice(0, pos).split('\n');
    throw new SyntaxError(`${message} (line ${lines.length}, column ${lines.at(-1)!.length + 1})`);
  }
  function match(re: RegExp): string | undefined {
    re.lastIndex = pos; const m = re.exec(source);
    if (m) { pos = re.lastIndex; return m[0]; }
  }
  function skip(): void { match(whitespace); }
  function accept(s: string): boolean { skip(); if (!source.startsWith(s,pos)) return false; pos += s.length; return true; }
  function expect(s: string): void { if (!accept(s)) error(`Expected ${s}`); }
  function limit(depth: number): void { if (depth > 256) error('Maximum nesting depth exceeded'); }
  function value(depth: number): NeoValue {
    limit(depth); skip();
    if (accept('{')) return object(true, depth + 1);
    if (accept('[')) {
      const a: NeoValue[] = [];
      if (accept(']')) return a;
      for (;;) { a.push(value(depth + 1)); if (accept(']')) return a; expect(','); if (accept(']')) return a; }
    }
    const s = match(quoted); if (s !== undefined) return JSON.parse(s) as string;
    const n = match(number); if (n !== undefined) { const result = Number(n); if (!Number.isFinite(result)) error('Number out of range'); return result; }
    const start = pos; const w = match(word);
    if (w === 'yes') return true; if (w === 'no') return false; if (w === 'nothing') return null;
    pos = start; return error('Expected a string, number, yes, no, nothing, array or block');
  }
  function object(nested: boolean, depth: number): NeoObject {
    limit(depth); const result: NeoObject = {};
    for (;;) {
      skip(); if (nested && accept('}')) return result;
      if (pos === source.length) { if (nested) error('Expected }'); return result; }
      const start = pos; const q = match(quoted); const key = q !== undefined ? JSON.parse(q) as string : match(word);
      if (key === undefined) error('Expected a key');
      if (Object.hasOwn(result,key)) { pos = start; error(`Duplicate key ${JSON.stringify(key)}`); }
      let item: NeoValue;
      if (accept('{')) item = object(true,depth+1);
      else if (accept('->')) item = value(depth+1);
      else if (accept('=>')) { const a = [value(depth+1)]; while (accept(',')) a.push(value(depth+1)); item = a; }
      else return error('Expected {, -> or =>');
      Object.defineProperty(result,key,{value:item, enumerable:true, writable:true, configurable:true});
    }
  }
  return object(false,0);
}

/** Serialize plain objects in native NEO syntax. */
export function stringify(data: unknown): string {
  const ancestors = new Set<object>();
  const plain = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null);
  const keyText = (key: string) => /^[A-Za-z_][A-Za-z0-9_-]*$/.test(key) ? key : JSON.stringify(key);
  const indent = (depth: number) => '    '.repeat(depth);
  function enter(x: object, depth: number, fn: () => string): string {
    if (depth > 256) throw new TypeError('Maximum nesting depth exceeded');
    if (ancestors.has(x)) throw new TypeError('NEO cannot represent circular references');
    ancestors.add(x); try { return fn(); } finally { ancestors.delete(x); }
  }
  function fields(obj: Record<string,unknown>, depth: number): string {
    return enter(obj,depth,() => Object.entries(obj).map(([key,v]) => indent(depth)+keyText(key)+(plain(v)?' '+block(v,depth):' -> '+encode(v,depth))).join('\n'));
  }
  function block(obj: Record<string,unknown>,depth: number): string {
    const content = fields(obj,depth+1); return content ? `{\n${content}\n${indent(depth)}}` : '{}';
  }
  function encode(x: unknown,depth: number): string {
    if (x === null) return 'nothing';
    if (typeof x === 'boolean') return x?'yes':'no';
    if (typeof x === 'string') return JSON.stringify(x);
    if (typeof x === 'number' && Number.isFinite(x)) return Object.is(x,-0)?'-0':String(x);
    if (Array.isArray(x)) return enter(x,depth,()=>`[${Array.from(x,v=>encode(v,depth+1)).join(', ')}]`);
    if (plain(x)) return block(x,depth);
    throw new TypeError('Unsupported NEO value');
  }
  if (!plain(data)) throw new TypeError('NEO requires a plain object at the document root');
  const output = fields(data,0); return output ? output+'\n' : '';
}
