#!/bin/bash
# translate.sh [package folder ...]: print each package as Rust and run cargo check on it, six at a time. A package with
# TypeScript source goes through run-typed.ts, and one published as plain JavaScript through run-js.ts.
# One line a package; tmp/log/<package>.emit lists what was refused and tmp/log/<package>.cargo what the compiler said.
M=$(cd "$(dirname "$0")/.." && pwd); T=${TRANSPILER:-$M/../tools/ccxt-ast-transpiler}
one() {
  n=$1; L=$M/tmp/log/$n; mkdir -p "$M/tmp/log"
  read -r version license kind archive < <(python3 -I "$M/tools/listed.py" "$n")
  [ -n "$version" ] || { echo "$n: not in packages.json"; return; }
  options=$(grep -E "^$n \|" "$M/packages.txt" | cut -d'|' -f2)
  if [ "$kind" = typed ]; then
    set -- run-typed.ts "$M/tmp/upstream/$n/src" "$M/tmp/rust/$n" --types "$M/tmp/types/node_modules"
  else
    set -- run-js.ts "$M/tmp/archives/$archive" "$M/tmp/rust/$n" --packages "$M/tmp/archives"
  fi
  cd "$T" && perl -e 'alarm 240; exec @ARGV' node_modules/.bin/tsx "$@" --name "$n" --version "$version" --license "$license" $options > "$L.emit" 2>&1; x=$?
  said=$(grep -E '^[^ ]+: [0-9]+ files' "$L.emit" || echo "$n: stopped (exit $x): $(grep -m1 Error "$L.emit")")
  [ $x = 0 ] || [ "$kind" = typed ] || { rm -rf "$M/tmp/rust/$n/src"; echo "$said"; return; }
  cd "$M/tmp/rust/$n" 2>/dev/null || { echo "$n: no output (exit $x)"; return; }
  rustfmt --edition 2021 src/lib.rs > /dev/null 2>&1
  CARGO_TARGET_DIR=$M/tmp/target/$n cargo check --quiet --message-format short > "$L.cargo" 2>&1
  echo "$said | $(find src -name '*.rs' -exec cat {} + | wc -l | tr -d ' ') lines of Rust | $(grep -cE 'error(\[|:)' "$L.cargo") compiler errors"
}
export -f one; export M T
printf '%s\n' ${*:-$(python3 -I "$M/tools/listed.py")} | xargs -P 6 -I{} bash -c 'one {}' | sort
