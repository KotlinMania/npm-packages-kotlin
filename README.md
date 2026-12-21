# npm-packages-kotlin

Kotlin Multiplatform ports of the npm packages that the Microsoft 365 Agents Toolkit's installer reaches and that no
KotlinMania library does the job of, one folder each, in one repository. They replace the hand-written stand-ins under
the Azure, MSAL and Teams SDK ports. Where a KotlinMania library does a package's job, the SDK ports use the library
instead ([What answers each package](#what-answers-each-package)).

A port is made by two translators and no hand edits:

1. To Rust, with [ast-transpiler](https://github.com/KotlinMania/ast-transpiler) (branch `kotlinmania/rust-emitter`).
   A package with TypeScript source goes through `run-typed.ts`, which asks the TypeScript checker for every type and
   prints the matching Rust type. A package published as plain JavaScript goes through `run-js.ts`, where every value is
   a `js::Value`. What either has no rule for it refuses, with the file and line; it never fills anything in.
2. Rust to Kotlin, with `rust-kotlin.kexe`. `neverthrow` and `uuid` go through it, and the Kotlin does not compile yet.

Two pieces are written by hand, both in ast-transpiler:

- `rust/js-value`, about 3,200 lines that are JavaScript's own values, operators and built-in objects. It keeps
  `undefined` and `null` apart, and a program that touches something it does not have stops and names it (`js-value has
  no Promise`).
- `rust/js-host`, about 1,250 lines that join the names of Node's modules to KotlinMania libraries. Nothing of Node is in
  it, and no npm package.

There is no Kotlin here yet. A port's folder arrives with its Kotlin and the upstream licence.

## Node's modules

Node is only what the output is compared with. A package that asks for one of Node's modules gets a KotlinMania library.
In Rust that is the crate the library is a port of, at the same version; in Kotlin, `rust-kotlin.kexe` turns the same
imports into the library's (`io.github.kotlinmania.ring.hmac` and so on), taken from Maven Local.

| What a package asks for | What answers |
|---|---|
| `crypto`: HMAC, signatures, reading keys, PBKDF2, random bytes | ring-kotlin (`ring` 0.17.14), pem-kotlin (`pem` 4.0.0), untrusted-kotlin (`untrusted` 0.9.0) |
| `crypto`: AES in GCM mode | `aes-gcm` 0.11.1, which no KotlinMania library is a port of yet; `ring` takes 12-byte nonces only, and `cryptr` encrypts with a 16-byte IV |
| `crypto.timingSafeEqual` | constant-time-eq-kotlin (`constant_time_eq` 0.3.1) |
| base64 in `buffer` | base64-kotlin (`base64` 0.22.1) |
| `URL` | url-kotlin (`url` 2.5.8) |
| `path.extname`, `process.env` and the like | rust-lang-kotlin (Rust's standard library) |
| hexadecimal text, `util.inherits`, `util.format`, the bare `Stream` class | no library matches; a few lines in `js-host` |
| `events`, the rest of `stream`, `util.inspect`, `assert` | no library matches yet; a package that uses them stops by name |

What `js-host` is not sure of stops the program and is never an error the package could catch. `jsonwebtoken` takes a key
that cannot be read for a password, so a key that Node reads and this does not must not look unreadable. RSA keys under
2,048 bits, RSA with SHA-1, P-521, a private key under a passphrase and PEM text that is not laid out plainly all stop.
AES-GCM takes IVs of 12 and 16 bytes and tags of 16; other IVs and tags, and text out in an encoding that holds bytes
back between calls, stop. `js-host`'s `examples/ciphers` holds it against Node: of 2,338 cases, 1,736 give what Node
gives, 602 stop and none differs, and Node's `cryptr` opens the values it encrypts.

The Kotlin of `js-value` and `js-host` does not compile yet: 2,271 errors on the JVM with rust-kotlin `aa62d4e`
(2026-12-20), most of them from the translator. A small Kotlin program that uses the libraries straight from Maven Local
shows where they stand:

| | JVM | macOS | JavaScript |
|---|---|---|---|
| HMAC, ring-kotlin 0.3.0 | right | right | right |
| RSA signing, PKCS#1 and PSS with SHA-256, ring-kotlin 0.3.0 | Node accepts both | Node accepts both | Node accepts both, on Node 22 and 24 |
| ECDSA P-256 signing, ring-kotlin 0.3.0 | Node accepts it | Node accepts it | Node accepts it, on Node 22 and 24 |
| PEM, base64, comparing in constant time | right | right | right |
| `URL`, url-kotlin 0.2.3 | resolves completely; 0.2.1 was right | not run | not run |

This is ring-kotlin 0.3.0 as published to Maven Local late on 2026-12-20, with rust-lang-kotlin 0.6.4 under it; the PKCS#1
signature, which is the same on every run, is the same on all four. On JavaScript the program loads three addons from the
libraries' klibs first: ring's, getrandom's and rust-lang-kotlin's `kmcore_native` (`globalThis.kmCoreNapiV2`). Without
the last, HMAC fails by name and the first RSA operation still crashes Node with a segmentation fault.

## What answers each package

Where a KotlinMania library does a package's job, the SDK ports use the library and the package is not ported. Of the
88 packages the installer reaches, a library answers 16 that the SDKs import, and semver in part; the 46 that only
those need go with them. 24 are still ported, in whole or in part: the 10 that no library does the job of, semver's
ranges, and the 13 they need. Two hold only types. Where no library does the job yet, the work is to port more to
Kotlin; npm is never used, and on JavaScript the libraries are their Kotlin/JS artifacts from Maven.

Node is still what the result is compared with. Where the library does not do what the package does, the join stops by
name; it never gives a different answer. Nothing joins an SDK's import to a library yet: `run-typed.ts` translates one
package at a time.

### A library answers these

| Package | What answers it | In Maven Local | Where it differs from the package |
|---|---|---|---|
| adm-zip | zip-kotlin (`zip` 2.4.2), flate2-kotlin | zip-kotlin not there |  |
| axios | reqwest-kotlin (`reqwest` 0.12.28) | 0.1.0-SNAPSHOT; it lists no KotlinMania library under it |  |
| axios-retry | reqwest-kotlin (`reqwest::retry`) | 0.1.0-SNAPSHOT; it lists no KotlinMania library under it | teamsfx-core waits 2^n × 100 ms between tries, and up to a fifth more at random (`exponentialDelay`); `reqwest::retry` tries again at once |
| form-data | reqwest-kotlin (`multipart`), mime-guess-kotlin (`mime_guess` 2.0.5) | reqwest-kotlin 0.1.0-SNAPSHOT; mime-guess-kotlin 0.1.1 complete |  |
| fs-extra | rust-lang-kotlin (`std::fs`), walkdir-kotlin (`walkdir` 2.5.0), serde-json-kotlin | walkdir-kotlin not there; serde-json-kotlin 0.2.0 has four versions missing under it |  |
| graceful-fs | rust-lang-kotlin (`std::fs`) | 0.6.3, complete | asked for by fs-extra and proper-lockfile |
| https-proxy-agent | reqwest-kotlin (`Proxy`) | 0.1.0-SNAPSHOT; it lists no KotlinMania library under it |  |
| js-yaml | serde-yaml-kotlin (`serde_yaml` 0.9.34) | not there | js-yaml reads timestamps as dates and applies `<<` merge keys; `serde_yaml` reads timestamps as text and applies merge keys only when asked (`Value::apply_merge`) |
| jsonwebtoken | JWT-Kotlin (`jwt-kmp`), with ring-kotlin for RSA | jwt-kmp 0.3.1 has two versions missing under it | JWT-Kotlin signs with HMAC only, and msal-node signs RS256 or PS256; ring-kotlin 0.3.0 signs RS256 and PS256 on the JVM, macOS and JavaScript |
| neverthrow | rust-lang-kotlin (`Result`) | 0.6.3, complete | the translator has no rules yet for `isOk`, `andThen` and the rest |
| node-fetch | reqwest-kotlin | 0.1.0-SNAPSHOT; it lists no KotlinMania library under it |  |
| semver | semver-kotlin (`semver` 1.0.27) for versions: `parse`, `valid`, `gte`, `lt`, `gt`, `lte`, `eq`, `rcompare`; semver's own port for the rest | 0.1.1, three versions missing under it. 0.3.2 does not compile, so it is not there: 53 errors as committed; regenerated with rust-kotlin `3e10edd` (branch `regenerate-rust-kotlin-3e10edd`, `c7c9190`), 238 against the rust-lang-kotlin 0.3.5 the translator leaves in the catalogue and 59 against 0.6.4 | the crate takes no `v` before a version; its ordering counts build metadata and npm's does not, so the join compares with `cmp_precedence` |
| strip-bom@4 | rust-lang-kotlin (`str::strip_prefix`) | 0.6.3, complete |  |
| strip-bom@5 | rust-lang-kotlin (`str::strip_prefix`) | 0.6.3, complete |  |
| tmp | tempfile-kotlin (`tempfile` 3.27.0) | not there |  |
| uuid | uuid-kotlin (`uuid` 1.20.0) | not there |  |
| validator | uuid-kotlin (`uuid` 1.20.0) | not there | teamsfx-core uses only `isUUID`, which takes the 36-character form with version 1 to 8 and the RFC variant, or the nil or max UUID; `uuid` reads any version and more forms, so the join checks those first |

### No library does the job of these

| Package | Why it is still ported |
|---|---|
| @feathersjs/hooks | no library composes hooks |
| @microsoft/app-manifest | Microsoft's own Toolkit package |
| ajv | no library checks a value against a JSON Schema (schemars-kotlin writes schemas) |
| cryptr | no library does what it does with a secret: a key by PBKDF2, then AES-256-GCM with a 16-byte IV, which `js-host` answers with `aes-gcm` so that values the Node Toolkit encrypted still decrypt |
| handlebars | no library for these templates |
| lodash | no library does `cloneDeep`, `merge`, `camelCase` and the rest on JavaScript values |
| semver, in part | no library takes npm's ranges (`\|\|`, hyphen ranges, x-ranges, comparators separated by spaces), `coerce` or `intersects`; teamsfx-core calls `satisfies` 10 times, `maxSatisfying` 7, `validRange` 2, `intersects` 1 and `coerce` 14. semver's port prints the same as semver in Node, these included |
| mustache | no library for these templates |
| proper-lockfile | no library takes the same locks, and the Node Toolkit takes them on the same files |
| typedi | no library is a container of services |
| yaml | teamsfx-core edits `m365agents.yml` with `parseDocument` and writes it back with its comments; `serde_yaml` drops them |

| What a kept port needs | Asked for by |
|---|---|
| ajv-draft-04 | ajv |
| ajv-formats | ajv |
| fast-deep-equal | ajv |
| fast-uri | ajv |
| json-schema-traverse | ajv |
| minimist | handlebars |
| neo-async | handlebars |
| reflect-metadata | typedi |
| require-from-string | ajv |
| retry | proper-lockfile |
| signal-exit | proper-lockfile |
| source-map | handlebars |
| wordwrap | handlebars |

### Needed only by a package a library answers

| Package | Asked for by |
|---|---|
| @babel/runtime | axios-retry |
| agent-base | https-proxy-agent |
| argparse | js-yaml |
| asynckit | form-data |
| at-least-node | fs-extra |
| buffer-equal-constant-time | jsonwebtoken |
| call-bind-apply-helpers | form-data |
| combined-stream | form-data |
| data-uri-to-buffer | node-fetch |
| debug | https-proxy-agent, follow-redirects |
| delayed-stream | form-data |
| dunder-proto | form-data |
| ecdsa-sig-formatter | jsonwebtoken |
| es-define-property | form-data |
| es-errors | form-data |
| es-object-atoms | form-data |
| es-set-tostringtag | form-data |
| fetch-blob | node-fetch |
| follow-redirects | axios |
| formdata-polyfill | node-fetch |
| function-bind | form-data |
| get-intrinsic | form-data |
| get-proto | form-data |
| gopd | form-data |
| has-symbols | form-data |
| has-tostringtag | form-data |
| hasown | form-data |
| is-retry-allowed | axios-retry |
| jsonfile | fs-extra |
| jwa | jsonwebtoken |
| jws | jsonwebtoken |
| lodash.includes | jsonwebtoken |
| lodash.isboolean | jsonwebtoken |
| lodash.isinteger | jsonwebtoken |
| lodash.isnumber | jsonwebtoken |
| lodash.isplainobject | jsonwebtoken |
| lodash.isstring | jsonwebtoken |
| lodash.once | jsonwebtoken |
| math-intrinsics | form-data |
| mime-db | form-data |
| mime-types | form-data |
| ms | jsonwebtoken, debug |
| node-domexception | node-fetch |
| safe-buffer | jsonwebtoken |
| universalify | fs-extra |
| web-streams-polyfill | node-fetch |

`@types/node` and `undici-types` hold only types.

## Where each package stands

This is the Rust stage of every package, also of those a library now answers: their programs in `behaviour/` stay, to
compare what the library gives with Node.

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

72 packages, two of them in two versions, so 74 folders. Measured 2026-12-19 with ast-transpiler `676f80d`, Node 22.23.2
and Rust 1.99.0.

49 print the same lines as the untouched original does in Node, from a program in `behaviour/` and, where they can run
here, from the tests the package carries:

| Package | Version | Lines compared | The package's own checks among them |
|---|---|---|---|
| asynckit | 0.4.0 | 62 |  |
| at-least-node | 1.0.0 | 14 |  |
| buffer-equal-constant-time | 1.0.1 | 25 | 6 |
| call-bind-apply-helpers | 1.0.2 | 37 |  |
| dunder-proto | 1.0.1 | 24 | 21 |
| ecdsa-sig-formatter | 1.0.11 | 705 |  |
| es-define-property | 1.0.1 | 7 | 5 |
| es-errors | 1.3.0 | 7 | 5 |
| es-object-atoms | 1.1.2 | 18 | 16 |
| es-set-tostringtag | 2.1.0 | 14 | 11 |
| fast-deep-equal | 3.1.3 | 3,364 |  |
| fast-uri | 3.1.9 | 5,808 | 2,058 |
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
| jsonwebtoken | 9.0.3 | 335 |  |
| jwa | 2.0.1 | 553 |  |
| jws | 4.0.1 | 3,325 |  |
| lodash | 4.18.1 | 2,281 |  |
| lodash.includes | 4.3.0 | 1,984 |  |
| lodash.isboolean | 3.0.3 | 56 |  |
| lodash.isinteger | 4.0.4 | 56 |  |
| lodash.isnumber | 3.0.3 | 56 |  |
| lodash.isplainobject | 4.0.6 | 56 |  |
| lodash.isstring | 4.0.1 | 56 |  |
| lodash.once | 4.1.1 | 50 |  |
| math-intrinsics | 1.1.0 | 4,493 |  |
| mime-db | 1.52.0 | 2,279 |  |
| mime-types | 2.1.35 | 3,537 |  |
| minimist | 1.2.8 | 229 | 153 |
| ms | 2.1.3 | 1,006 |  |
| mustache | 4.2.0 | 68 |  |
| neo-async | 2.6.2 | 2,359 |  |
| retry | 0.12.0 | 26 |  |
| safe-buffer | 5.2.1 | 1,242 |  |
| semver | 7.8.6 | 24,108 |  |
| source-map | 0.6.1 | 20 |  |
| strip-bom | 4.0.0 | 14 |  |
| strip-bom | 5.0.0 | 14 |  |
| universalify | 2.0.1 | 2 |  |
| validator | 13.15.35 | 245 |  |
| wordwrap | 1.0.0 | 404 |  |

Beside these lines are 223 random signatures (ECDSA and PSS). They differ on every run, so Node verifies each one instead.

The other 25:

- `types-node` and `undici-types` hold only type declarations.
- `formdata-polyfill` translates and compiles. It has not been compared: it needs `Blob` and `File`.
- `axios-retry` waits for `babel-runtime`.
- `delayed-stream` and `combined-stream` translate and compile, and stop by name at the first stream.
- 19 are refused: adm-zip, argparse, axios, cryptr, debug, follow-redirects, form-data, fs-extra, graceful-fs, handlebars,
  jsonfile, node-domexception, proper-lockfile, require-from-string, signal-exit and tmp, which need `fs`, `zlib`, `os`,
  `http`, `events`, `assert` and others, and babel-runtime, fetch-blob and node-fetch, which are ES modules, whose imports
  there is no rule for yet. Several also use `async`, generators or a class that extends another, which have no rule
  either. `handlebars` and `require-from-string` make new code from text while they run, which a translation cannot do.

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
- `URL` follows a newer Unicode version than Node 22 does. A host with a letter outside the writing systems that both were
  seen to treat alike stops by name, and so do the few forms of address where Node departs from the URL Standard.
- A function has its source text only where the package is translated with `--text`. `lodash` is, because it compares the
  text of constructors.
- `get-intrinsic` and `lodash` look whether the host has certain objects. They are told it has none of those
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
counts as the same only if both sides finished and Node itself passed every one of those tests. The keys it signs with are
made for each run by `tools/keys.cjs` under `tmp/`, and none is ever tracked.
