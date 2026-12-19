#!/bin/bash
# compare.sh <package folder>: run behaviour/<package>/behaviour.ts under Node against the original and as Rust against
# the translation, and compare what they print. The original is the source as it was fetched: a program that needs an
# internal function cannot have it. It is the same only if both sides finished and printed something.
M=$(cd "$(dirname "$0")/.." && pwd); T=${TRANSPILER:-$M/../tools/ccxt-ast-transpiler}; n=$1; C=$M/tmp/compare/$n; B=$M/behaviour/$n/behaviour.ts
rm -rf "$C/ts"; mkdir -p "$C/ts"; cp -R "$M/tmp/upstream/$n/src" "$C/ts/src"; cp "$B" "$C/ts/src/behaviour.ts"
cat > "$C/ts/run.ts" <<'R'
import { behaviour, combined } from './src/behaviour'
Promise.resolve(behaviour()).then(async a => { for (const l of [...a, ...await combined()]) console.log(l) })
R
A=; grep -q 'export async function behaviour' "$B" && A=async
cd "$T" && NODE_ENV=test node_modules/.bin/tsx "$C/ts/run.ts" > "$C/node.txt" 2> "$C/node.err"; a=$?; echo "Node: exit $a, $(wc -l < "$C/node.txt" | tr -d ' ') lines"; head -5 "$C/node.err"
node_modules/.bin/tsx run-typed.ts "$C/ts/src" "$C/rust" --name "$n" --version 0.0.0 --license MIT --types "$M/tmp/types/node_modules" $(grep -E "^$n \|" "$M/packages.txt" | cut -d'|' -f2)
mkdir -p "$C/rust/src/bin"; cat > "$C/rust/src/bin/behaviour.rs" <<R
macro_rules! run { (async \$f:path) => { show(futures::executor::block_on(\$f().ok().expect("started")).ok().expect("finished")) }; (\$f:path) => { show(\$f().ok().expect("finished")) } }
fn show(lines: std::rc::Rc<std::cell::RefCell<Vec<String>>>) { for line in lines.borrow().iter() { println!("{line}"); } }
fn main() { run!($A ${n//-/_}::behaviour::behaviour); run!($A ${n//-/_}::behaviour::combined); }
R
cd "$C/rust" && CARGO_TARGET_DIR=$M/tmp/target NODE_ENV=test cargo run --quiet --message-format short --bin behaviour > "$C/rust.txt" 2> "$C/rust.err"; b=$?; echo "Rust: exit $b, $(wc -l < "$C/rust.txt" | tr -d ' ') lines"; grep -E 'error|panicked' "$C/rust.err" | head -15 | cut -c1-400
[ $a = 0 ] && [ $b = 0 ] && [ -s "$C/node.txt" ] || { echo "NOT COMPARED: one side did not finish"; exit 1; }
diff "$C/node.txt" "$C/rust.txt" > "$C/diff.txt" && echo "SAME OUTPUT" || { echo DIFFERENT; head -8 "$C/diff.txt"; exit 1; }
