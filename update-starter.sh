#!/usr/bin/env bash
# Pull the latest AL-Starter ControlAddIn and copy its plumbing into every game
# Commit the new submodule pointer in BC-Games afterwards
# that is built on it (games with src/ControlAddIn/js/starter.js).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
UP="$ROOT/_vendor/AL-StarterControlAddIn"

git -C "$ROOT" submodule update --init --remote _vendor/AL-StarterControlAddIn
echo "Starter now at $(git -C "$UP" log --oneline -1)"

for game in "$ROOT"/games/*/; do
  [ -f "$game/src/ControlAddIn/js/starter.js" ] || continue
  cp "$UP"/src/ControlAddIn/js/{height,keyforwarder,starter,startup}.js "$game/src/ControlAddIn/js/"
  cp "$UP"/src/ControlAddIn/css/starter.css "$game/src/ControlAddIn/css/"
  cp "$UP"/LICENSE "$game/src/ControlAddIn/LICENSE-AL-Starter.txt"
  echo "Updated $(basename "$game") - review with: git -C \"$game\" diff"
done
