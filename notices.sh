#!/usr/bin/env bash
# Writes THIRD-PARTY-NOTICES.md for a game from the vendored starter's license.
# Usage: ./notices.sh <game folder>
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
GAME="${1:?usage: ./notices.sh <game folder>}"
{
  cat <<'HEAD'
# Third-party notices

This game's own code is licensed under the terms in [LICENSE](LICENSE).

The following files are copied unchanged from
[AL-Starter ControlAddIn](https://github.com/hougaard/AL-StarterControlAddIn)
and are used under the license below:

- `src/ControlAddIn/js/height.js`
- `src/ControlAddIn/js/keyforwarder.js`
- `src/ControlAddIn/js/starter.js`
- `src/ControlAddIn/js/startup.js`
- `src/ControlAddIn/css/starter.css`

---

HEAD
  cat "$ROOT/_vendor/AL-StarterControlAddIn/LICENSE"
} > "$GAME/THIRD-PARTY-NOTICES.md"
