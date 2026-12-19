#!/bin/bash
# translate.sh [package folder ...]: print each package's TypeScript as Rust and run cargo check on it, four at a time.
# One line a package; tmp/log/<package>.emit lists what was refused and tmp/log/<package>.cargo what the compiler said.
M=$(cd "$(dirname "$0")/.." && pwd); T=${TRANSPILER:-$M/../tools/ccxt-ast-transpiler}
one() {
  n=$1; L=$M/tmp/log/$n; mkdir -p "$M/tmp/log"
  read -r version license < <(python3 -I -c "import json,sys; print(*next((p['version'], p['licence']) for p in json.load(open(sys.argv[1])) if p['name'].lstrip('@').replace('/', '-') == sys.argv[2]))" "$M/packages.json" "$n")
  cd "$T" && perl -e 'alarm 240; exec @ARGV' node_modules/.bin/tsx run-typed.ts "$M/tmp/upstream/$n/src" "$M/tmp/rust/$n" --name "$n" --version "$version" --license "$license" --types "$M/tmp/types/node_modules" $(grep -E "^$n \|" "$M/packages.txt" | cut -d'|' -f2) > "$L.emit" 2>&1; x=$?
  cd "$M/tmp/rust/$n" 2>/dev/null || { echo "$n: no output (exit $x)"; return; }
  rustfmt --edition 2021 src/lib.rs > /dev/null 2>&1
  CARGO_TARGET_DIR=$M/tmp/target/$n cargo check --quiet --message-format short > "$L.cargo" 2>&1
  echo "$(grep -E '^[^ ]+: [0-9]+ files' "$L.emit" || echo "$n: stopped (exit $x): $(grep -m1 Error "$L.emit")") | $(find src -name '*.rs' -exec cat {} + | wc -l | tr -d ' ') lines of Rust | $(grep -cE 'error(\[|:)' "$L.cargo") compiler errors"
}
export -f one; export M T
printf '%s\n' ${*:-$(ls "$M/tmp/upstream")} | xargs -P 4 -I{} bash -c 'one {}' | sort
