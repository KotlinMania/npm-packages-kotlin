#!/bin/bash
# compare-untyped.sh [package folder ...]: for a package published as plain JavaScript, run behaviour/<package>/behaviour.js
# and the tests the package carries (behaviour/own-tests.txt), in Node on the untouched archive and as Rust on the
# translation, and compare every line. It is the same only if both sides finished, printed something, and Node itself
# passed each of the package's tests. tmp/compare/<package>/{node,rust}.txt hold what each side printed.
M=$(cd "$(dirname "$0")/.." && pwd); T=${TRANSPILER:-$M/../tools/ccxt-ast-transpiler}; C=$M/tmp/compare; W=$C/untyped; export M T C W TZ=UTC
export NODE_PATH=$C/modules; mkdir -p "$C/modules" "$W"
for d in "$M"/tmp/archives/*/*/; do n=$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]+"package.json"))["name"])' "$d"); mkdir -p "$(dirname "$C/modules/$n")"; [ -e "$C/modules/$n" ] || ln -s "$d" "$C/modules/$n"; done
prepare() {
  n=$1; J=$C/$n/js; rm -rf "$J" "$C/$n"/*.txt; mkdir -p "$J/node_modules"
  read -r version license kind archive < <(python3 -I "$M/tools/listed.py" "$n"); [ "$kind" = untyped ] || { echo "$n: not an untyped package" > "$C/$n/said.txt"; return; }
  name=$(python3 -I -c 'import json,sys; print(json.load(open(sys.argv[1]))["name"])' "$M/tmp/archives/$archive/package.json")
  mkdir -p "$(dirname "$J/node_modules/$name")"; cp -R "$M/tmp/archives/$archive" "$J/node_modules/$name"; cp -R "$M/behaviour/aid" "$J/aid"
  for aid in tape assert; do mkdir -p "$J/node_modules/$aid"; echo "{\"name\":\"$aid\",\"version\":\"0.0.0\"}" > "$J/node_modules/$aid/package.json"; done
  echo "module.exports = require('../../aid/tape');" > "$J/node_modules/tape/index.js"; echo "module.exports = require('../../aid/tape').assert;" > "$J/node_modules/assert/index.js"
  { echo "'use strict';"
    [ -f "$M/behaviour/$n/behaviour.js" ] && { cp "$M/behaviour/$n/behaviour.js" "$J/behaviour.js"; echo "require('./behaviour');"; }
    for t in $(grep -E "^$n \|" "$M/behaviour/own-tests.txt" | cut -d'|' -f2); do if [ "$t" = mocha ]; then echo "require('./aid/tape').mocha();"; else echo "print('file $t'); require('./node_modules/$name/$t');"; fi; done; } > "$J/run.js"
  grep -q require "$J/run.js" || { echo "$n: no behaviour program and no tests" > "$C/$n/said.txt"; return; }
  options=$(grep -E "^$n \|" "$M/packages.txt" | cut -d'|' -f2)
  without=$(echo "$options" | sed -n 's/.*--without \([^ ]*\).*/\1/p')
  # Node: the same names taken away, and `assert` the same stand-in
  cat > "$J/main.cjs" <<R
const Module = require('module'), was = Module._resolveFilename; Module._resolveFilename = function (r, ...a) { return was.call(this, r === 'assert' ? '$J/node_modules/assert/index.js' : r, ...a); };
const out = console.log.bind(console); globalThis.print = s => { out(s); };
for (const n of '$without'.split(',').filter(Boolean)) delete globalThis[n];
require('./run.js');
R
  (cd "$J" && perl -e 'alarm 30; exec @ARGV' node main.cjs > ../node.txt 2> ../node.err); echo $? > "$C/$n/node.exit"
  (cd "$T" && node_modules/.bin/tsx run-js.ts "$J" "$W/$n" --only --also run.js --name "compare-$n" --packages "$M/tmp/archives" $options) > "$C/$n/emit.txt" 2>&1 || { echo "$n: not translated: $(grep -m3 -E 'refused  |Error' "$C/$n/emit.txt" | tr '\n' ' ')" > "$C/$n/said.txt"; return; }
  # what it requires is the translation in tmp/rust
  sed -i '' "s#path = \"\.\./\([a-z]\)#path = \"$M/tmp/rust/\1#; s#path = \"\.\./.*js-value\"#path = \"$T/rust/js-value\"#" "$W/$n/Cargo.toml"
  mkdir -p "$W/$n/src/bin"; cat > "$W/$n/src/main.rs" <<R
#![allow(non_snake_case, non_upper_case_globals, unused)]
$(grep -v '^#!' "$W/$n/src/lib.rs")
fn main() {
    // a deep recursion in JavaScript needs more than the main thread has
    let t = std::thread::Builder::new().stack_size(256 << 20).spawn(|| {
        use js_value as js;
        let print = js::realm::native("print", 1, |cx| { println!("{}", js::to_string(&cx.args[0])?.text()); Ok(js::Value::Undefined) });
        js::put(&js::global(), "print", print).ok().expect("a global");
        if let Err(e) = run::exports() { eprintln!("uncaught: {}", js::shown(&e)); std::process::exit(1); }
    }).expect("a thread");
    if t.join().is_err() { std::process::exit(101); }
}
R
  rm "$W/$n/src/lib.rs"; rmdir "$W/$n/src/bin"
}
check() {
  n=$1; [ -f "$C/$n/said.txt" ] && { cat "$C/$n/said.txt"; return; }
  b="$M/tmp/target/compare/debug/compare-${n//./-}"; [ -x "$b" ] || { echo "$n: did not compile"; return; }
  perl -e 'alarm 30; exec @ARGV' "$b" > "$C/$n/rust.txt" 2> "$C/$n/rust.err"; r=$?; a=$(cat "$C/$n/node.exit"); lines=$(wc -l < "$C/$n/node.txt" | tr -d ' ')
  own=$(grep -cE '^ *ok ' "$C/$n/node.txt"); bad=$(grep -cE '^ *NOT OK ' "$C/$n/node.txt")
  if [ "$a" != 0 ] || [ ! -s "$C/$n/node.txt" ]; then echo "$n: NOT COMPARED, Node did not finish: $(grep -m1 Error "$C/$n/node.err")"; return; fi
  if [ "$bad" != 0 ]; then echo "$n: NOT COMPARED, Node fails $bad of the package's tests: $(grep -m1 'NOT OK' "$C/$n/node.txt" | cut -c1-300)"; return; fi
  if [ $r != 0 ]; then echo "$n: stopped after $(wc -l < "$C/$n/rust.txt" | tr -d ' ') of $lines lines: $(grep -m1 -A1 panicked "$C/$n/rust.err" | tail -1 | cut -c1-300)$([ $r = 142 ] && echo "no end after 30 s")$(grep -m1 uncaught "$C/$n/rust.err" | cut -c1-300)"; return; fi
  diff "$C/$n/node.txt" "$C/$n/rust.txt" > "$C/$n/diff.txt" && echo "$n: SAME OUTPUT, $lines lines$([ "$own" = 0 ] || echo ", $own of the package's own checks")" || echo "$n: DIFFERENT, $(grep -c '^<' "$C/$n/diff.txt") of $lines lines"
}
export -f prepare check
listed() { { ls "$M/behaviour"; grep -E '^[a-z]' "$M/behaviour/own-tests.txt" | cut -d' ' -f1; } | sort -u | while read -r n; do
  if [ ! -f "$M/behaviour/$n/behaviour.ts" ] && python3 -I "$M/tools/listed.py" "$n" | grep -q ' untyped '; then echo "$n"; fi; done; }
L=$*; [ -n "$L" ] || L=$(listed)
printf '%s\n' $L | xargs -P 6 -I{} bash -c 'prepare {}'
{ echo '[workspace]'; echo 'resolver = "2"'; echo 'members = ['; for d in "$W"/*/; do n=$(basename "$d"); [ -f "$d/src/main.rs" ] && [ ! -f "$C/$n/said.txt" ] && echo "  \"$n\","; done; echo ']'; } > "$W/Cargo.toml"
rm -f "$M"/tmp/target/compare/debug/compare-*; (cd "$W" && CARGO_TARGET_DIR=$M/tmp/target/compare cargo build --quiet --keep-going --message-format short > "$C/cargo.txt" 2>&1) || grep -E 'error' "$C/cargo.txt" | head -8 | cut -c1-300
printf '%s\n' $L | xargs -P 8 -I{} bash -c 'check {}' | sort
