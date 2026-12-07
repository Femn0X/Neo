# Neo 0.2.0

Native NEO configuration parser, CLI and TypeScript serialization toolkit. This continues the TypeScript scaffold created from the empty original archive; it is not the original Rust implementation.

## Quick start

Requires Node.js 20+. After cloning the repository, install dependencies and build:

```sh
npm install
npm run build
npm test
node dist/cli.js parse examples/conf.neo
node dist/cli.js check examples/conf.neo
node dist/cli.js convert examples/conf.neo --to json
```

Optionally register the `neo` command:

```sh
npm link
neo parse examples/conf.neo
neo convert examples/conf.neo --to yaml
neo convert examples/conf.neo --to json > conf.json
neo convert conf.json --to neo
```

`neo --help` displays options. Input formats are inferred from extensions, or specified via `--from`; `-` reads standard input. The default output is JSON. Invalid inputs return a nonzero exit code with an error on stderr.

## Native syntax

```neo
# Comments
application {
    name -> "NEO"
    version -> 1.0
    active -> yes
    allowed_ports => 80, 443, 8080
    tags -> ["Linux", "Programming"]
    password -> nothing
}
```

- `key { ... }`: nested object; `key -> value`: single value; `key => a, b`: list of one or more values.
- `yes`, `no`, `nothing` map to true, false and null respectively.
- Double-quoted strings and quoted keys use JSON escapes. Numbers use JavaScript number semantics; `1.0` becomes `1`, and large integers can lose precision.
- Bracket arrays can be empty, nested or multiline, with optional trailing commas. Blocks can also appear in arrays.
- Comments begin with `#` outside strings. Duplicate keys, malformed syntax, excessive nesting and unsupported values are rejected. Syntax errors report line and column.
- The serializer normalizes layout, uses bracket arrays, and does not preserve comments or number spelling.

## Library API

```js
import neo from './dist/index.js';
const config = neo.parseFile('./examples/conf.neo');
console.log(neo.toJSON(config));
console.log(neo.toYAML(config));
console.log(neo.stringify(config));
```

Named exports and the default namespace include `parse`, `parseFile`, `stringify`, `fromNEO`, `toNEO`, `toJSON`, `fromJSON`, `toYAML`, `fromYAML`, `toTOML`, `fromTOML`. The native parser returns a typed `NeoObject`; the other parsers return `unknown`. Validate config against your application's schema.

TOML cannot represent null, so converting the example containing `password -> nothing` to TOML raises an error instead of silently removing that value. Remove or replace null values deliberately before exporting to TOML.

## Verification

The 7 native/CLI and 3 JSON tests passed on Node 22 during packaging of v0.2.0. YAML/TOML integration and Node 20 runtime were not verified in that environment. After installing dependencies, run `npm test` and commit the generated lockfile.
