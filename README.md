# npm-packages-kotlin

Kotlin Multiplatform ports of the npm packages that the Microsoft 365 Agents Toolkit's installer reaches: 86 packages,
one folder each, in one repository. They replace the hand-written stand-ins under the Azure, MSAL and Teams SDK ports.

A port is made by two translators and no hand edits:

1. To Rust, with [ast-transpiler](https://github.com/KotlinMania/ast-transpiler) (branch `kotlinmania/rust-emitter`).
   A package with TypeScript source goes through `run-typed.ts`, which asks the TypeScript checker for every type and
   prints the matching Rust type. A package published as plain JavaScript goes through `run-js.ts`, where every value is
   a `js::Value`. What either has no rule for it refuses, with the file and line; it never fills anything in.
2. Rust to Kotlin, with `rust-kotlin.kexe`. `neverthrow` and `uuid` go through it, and the Kotlin does not compile yet.

One piece is written by hand: `rust/js-value` in ast-transpiler, about 3,200 lines that are JavaScript's own values,
operators and built-in objects. It keeps `undefined` and `null` apart, and a program that touches something it does not
have stops and names it (`js-value has no Promise`).

There is no Kotlin here yet. A port's folder arrives with its Kotlin and the upstream licence.

## Where each package stands

### Published with TypeScript source

Measured 2026-12-18 with ast-transpiler `20a9980`, TypeScript 5.9.3 and Rust 1.99.0.

| Package | Version | Files | Refused | Compiler errors | Same output as the original |
|---|---|---|---|---|---|
| neverthrow | 3.2.0 | 6 | 0 | 0 | yes, 41 lines |
| uuid | 11.1.1 | 22 | 0 | 0 | yes, 901 lines |
| data-uri-to-buffer | 4.0.1 | 1 | 2 | 2 | |
| agent-base | 6.0.2 | 2 | 8 | 0 | |
| https-proxy-agent | 5.0.1 | 3 | 10 | 0 | |
| ajv-draft-04 | 1.0.0 | 6 | 21 | 7 | |
| @feathersjs/hooks | 0.6.5 | 5 | 28 | 11 | |
| ajv-formats | 3.0.1 | 3 | 30 | 3 | |
| typedi | 0.10.0 | 18 | 32 | 8 | |
| yaml | 2.9.1 | 78 | 305 | 67 | |
| web-streams-polyfill | 3.3.3 | 47 | 366 | 78 | |
| ajv | 8.20.0 | 106 | 456 | 2 | |
| @microsoft/app-manifest | 1.1.4 | 58 | 569 | 18 | |
| reflect-metadata | 0.1.14 | 1 | 1, the whole file | 0 | |

A package with refusals is not finished, whatever the compiler says of the part that was printed.

`uuid` is printed with the files its own browser build uses for MD5, SHA-1 and the missing `crypto.randomUUID`
(`packages.txt`).

### Published as plain JavaScript

72 packages, two of them in two versions, so 74 folders. Measured 2026-12-19 with ast-transpiler `fc14aac`, Node 22.23.2
and Rust 1.99.0.

42 print the same lines as the untouched original does in Node, from a program in `behaviour/` and, where they can run
here, from the tests the package carries:

| Package | Version | Lines compared | The package's own checks among them |
|---|---|---|---|
| asynckit | 0.4.0 | 62 |  |
| at-least-node | 1.0.0 | 14 |  |
| call-bind-apply-helpers | 1.0.2 | 37 |  |
| dunder-proto | 1.0.1 | 24 | 21 |
| es-define-property | 1.0.1 | 7 | 5 |
| es-errors | 1.3.0 | 7 | 5 |
| es-object-atoms | 1.1.2 | 18 | 16 |
| es-set-tostringtag | 2.1.0 | 14 | 11 |
| fast-deep-equal | 3.1.3 | 3,364 |  |
| fast-uri | 3.1.9 | 1,567 | 1,453 |
| function-bind | 1.1.2 | 9 |  |
| get-intrinsic | 1.3.0 | 152 |  |
| get-proto | 1.0.1 | 25 | 21 |
| gopd | 1.2.0 | 7 | 4 |
| has-symbols | 1.1.0 | 18 | 15 |
| has-tostringtag | 1.0.2 | 9 | 6 |
| hasown | 2.0.4 | 21 |  |
| is-retry-allowed | 2.2.0 | 35 |  |
| js-yaml | 4.3.3 | 1,349 |  |
| json-schema-traverse | 1.0.0 | 25 | 10 |
| lodash.includes | 4.3.0 | 1,984 |  |
| lodash.isboolean | 3.0.3 | 56 |  |
| lodash.isinteger | 4.0.4 | 56 |  |
| lodash.isnumber | 3.0.3 | 56 |  |
| lodash.isplainobject | 4.0.6 | 56 |  |
| lodash.isstring | 4.0.1 | 56 |  |
| lodash.once | 4.1.1 | 50 |  |
| lodash | 4.18.1 | 2,281 |  |
| math-intrinsics | 1.1.0 | 4,493 |  |
| mime-db | 1.52.0 | 2,279 |  |
| minimist | 1.2.8 | 229 | 153 |
| ms | 2.1.3 | 1,006 |  |
| mustache | 4.2.0 | 68 |  |
| neo-async | 2.6.2 | 2,359 |  |
| retry | 0.12.0 | 26 |  |
| semver | 7.8.6 | 24,108 |  |
| source-map | 0.6.1 | 20 |  |
| strip-bom | 5.0.0 | 14 |  |
| strip-bom | 4.0.0 | 14 |  |
| universalify | 2.0.1 | 2 |  |
| validator | 13.15.35 | 245 |  |
| wordwrap | 1.0.0 | 404 |  |

The other 32:

- `types-node` and `undici-types` hold only type declarations.
- `formdata-polyfill` translates and compiles. It has not been compared: it needs `Blob` and `File`.
- `axios-retry` waits for `babel-runtime`, and `ecdsa-sig-formatter` for `safe-buffer`.
- 27 are refused. 24 of them need one of Node's own modules, which has no port yet: `buffer`, `crypto`, `events`, `fs`,
  `path`, `stream`, `util` and others. They are adm-zip, argparse, axios, buffer-equal-constant-time, combined-stream,
  cryptr, debug, delayed-stream, follow-redirects, form-data, fs-extra, graceful-fs, handlebars, jsonfile, jsonwebtoken,
  jwa, jws, mime-types, node-domexception, proper-lockfile, require-from-string, safe-buffer, signal-exit and tmp. The
  other three, babel-runtime, fetch-blob and node-fetch, are ES modules, whose imports there is no rule for yet. Several
  of the 27 also use `async`, generators or a class that extends another, which have no rule either.

The layer and the printer are also held against the official JavaScript conformance tests
([test262](https://github.com/tc39/test262) at `2d7b22a`), over the parts of the language that are in reach. A test counts
only if Node passes it in the same wrapping.

| Mode | Tests | Pass | Refused | Stopped by name | Wrong |
|---|---|---|---|---|---|
| Sloppy | 18,871 | 15,039 | 2,065 | 1,767 | 0 |
| Strict | 18,156 | 14,646 | 1,844 | 1,666 | 0 |

## Where the Rust differs from JavaScript

In a package with TypeScript source:

- A promise in JavaScript starts at once; a Rust future starts when it is first awaited.
- Reading past the end of an array gives `undefined` in JavaScript. Here it gives `NaN` from an array of numbers and an
  error from any other, unless the value is only tested or written as text.
- `x!` and `x as T` on a missing value fail at that place, not at the first use.
- Where a package declares a type that is not true, the program stops there.
- `Array.prototype.concat` does not spread an item that is itself an array when its type is a type parameter.
- `Object.keys` and object spread leave out a property that holds `undefined`, and use the declared order.
- A string cut in the middle of a surrogate pair holds U+FFFD there.

In a package published as plain JavaScript:

- The last digit of `Math.pow` can differ. The standard leaves it to the engine.
- Local time is known only for `TZ=UTC`; any other time zone stops by name.
- `fast-uri` stops by name on a host with `%` or a letter outside ASCII, where it asks Node's `URL`.
- A function has its source text only where the package is translated with `--text`. `lodash` is, because it compares the
  text of constructors.
- `get-intrinsic`, `lodash` and `semver` look whether the host has certain objects. They are told it has none of those
  named in `packages.txt`, and take the path they have for such a host. That holds for the whole program.
- An error that shows a function without its text says `function`.

## Running it

`packages.json` pins every source: the npm archive by its integrity hash and, where the TypeScript is not in the archive,
the git commit. `tmp/` holds what is fetched and printed and is never tracked.

```bash
python3 -I tools/fetch.py
```

```bash
tools/translate.sh neverthrow uuid
```

```bash
tools/compare.sh uuid
```

The scripts expect `ast-transpiler` at `../tools/ccxt-ast-transpiler`; set `TRANSPILER` for another place.
`compare.sh` runs `behaviour/<package>/behaviour.ts` under Node on the original and as Rust on the translation.

For the packages published as plain JavaScript, all of them or those named:

```bash
tools/compare-untyped.sh semver lodash
```

It runs `behaviour/<package>/behaviour.js` and the package's own tests listed in `behaviour/own-tests.txt`. A package
counts as the same only if both sides finished and Node itself passed every one of those tests.
