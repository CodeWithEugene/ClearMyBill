#!/usr/bin/env bash
# Runs every check CI would run, locally: API, client and program. Usage: scripts/check.sh [api|client|program]
set -euo pipefail
cd "$(dirname "$0")/.."
only="${1:-all}"

run() { printf '\n\033[1m▶ %s\033[0m\n' "$1"; }

if [[ $only == all || $only == api ]]; then
  run "API: tests and types (server/api)"
  (cd server/api && npm test && npx tsc --noEmit)
fi

if [[ $only == all || $only == client ]]; then
  run "Client: lint, types, tests, build (client)"
  (cd client && npx eslint . && npx next typegen && npx tsc --noEmit && npm test && npx next build)
fi

if [[ $only == all || $only == program ]]; then
  run "Program: build and tests (server)"
  export PATH="$HOME/.local/share/solana/install/active_release/bin:$HOME/.avm/bin:$PATH"
  (cd server && anchor build && npm test)
fi

printf '\n\033[1;32m✓ All checks passed\033[0m\n'
