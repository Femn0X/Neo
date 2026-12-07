#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { parse, stringify } from './native.js';
import { fromJSON, toJSON } from './json.js';
const formats = new Set(['neo','json','yaml','toml']);
async function main(args: string[]): Promise<void> {
  if (!args.length || args.includes('--help') || args.includes('-h')) {
    console.log('Usage: neo [parse|check|convert] <file|-> [--from neo|json|yaml|toml] [--to neo|json|yaml|toml]\nExamples:\n  neo parse conf.neo\n  neo check conf.neo\n  neo convert conf.neo --to yaml\n  neo convert conf.json --to neo\nUse - for stdin. Default output is JSON.'); return;
  }
  const command = ['parse','check','convert'].includes(args[0]!)?args.shift()!:'parse';
  const file = args.shift(); if (!file || (file.startsWith('-') && file !== '-')) throw new Error('Expected input file; see --help');
  let from = file==='-'?'neo':extname(file).slice(1).toLowerCase()||'neo'; if (from==='yml') from='yaml'; let to='json';
  while (args.length) {
    const flag=args.shift(); if (flag!=='--from' && flag!=='--to') throw new Error(`Unknown option ${flag}`);
    const f=args.shift(); if (!f || !formats.has(f)) throw new Error(`Invalid format for ${flag}`);
    if (flag==='--from') from=f; else to=f;
  }
  if (!formats.has(from)) throw new Error(`Unknown input format ${from}; specify --from`);
  const text=readFileSync(file==='-'?0:file,'utf8');
  const data=from==='neo'?parse(text):from==='json'?fromJSON(text):from==='yaml'?(await import('./yaml.js')).fromYAML(text):(await import('./toml.js')).fromTOML(text);
  if (command==='check') { console.log('Valid '+from.toUpperCase()); return; }
  const output=to==='neo'?stringify(data):to==='json'?toJSON(data):to==='yaml'?(await import('./yaml.js')).toYAML(data):(await import('./toml.js')).toTOML(data);
  process.stdout.write(output.endsWith('\n')?output:output+'\n');
}
main(process.argv.slice(2)).catch((error: unknown)=>{ console.error('neo: '+(error instanceof Error?error.message:String(error))); process.exitCode=1; });
