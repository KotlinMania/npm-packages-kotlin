# npm-packages-kotlin

Kotlin Multiplatform ports of the npm packages that the Microsoft 365 Agents Toolkit's installer reaches: 86 packages,
one folder each, in one repository. They replace the hand-written stand-ins under the Azure, MSAL and Teams SDK ports.

A port is made by two translators and no hand edits:

1. TypeScript to Rust, with [ast-transpiler](https://github.com/KotlinMania/ast-transpiler) (branch
   `kotlinmania/rust-emitter`, `run-typed.ts`). It asks the TypeScript checker for every type and prints the matching
   Rust type. What it has no rule for it refuses, with the file and line; it never fills anything in.
2. Rust to Kotlin, with `rust-kotlin.kexe`. Not started: it waits for arrays and slices in native memory in
   `rust-lang-kotlin`.

There is no Kotlin here yet. A port's folder arrives with its Kotlin and the upstream licence.

## Where each package stands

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

A package with refusals is not finished, whatever the compiler says of the part that was printed. The other 72 packages
are published as JavaScript only, and nothing of them is translated.

`uuid` is printed with the files its own browser build uses for MD5, SHA-1 and the missing `crypto.randomUUID`
(`packages.txt`).

## Where the Rust differs from JavaScript

- A promise in JavaScript starts at once; a Rust future starts when it is first awaited.
- Reading past the end of an array gives `undefined` in JavaScript. Here it gives `NaN` from an array of numbers and an
  error from any other, unless the value is only tested or written as text.
- `x!` and `x as T` on a missing value fail at that place, not at the first use.
- Where a package declares a type that is not true, the program stops there.
- `Array.prototype.concat` does not spread an item that is itself an array when its type is a type parameter.
- `Object.keys` and object spread leave out a property that holds `undefined`, and use the declared order.
- A string cut in the middle of a surrogate pair holds U+FFFD there.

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
