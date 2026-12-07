import { readFileSync } from 'node:fs';
import { parse } from './native.js';
import type { NeoObject } from './native.js';
export function parseFile(path: string | URL): NeoObject { return parse(readFileSync(path,'utf8')); }
