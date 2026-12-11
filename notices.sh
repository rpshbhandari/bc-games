#!/usr/bin/env bash
# Writes THIRD-PARTY-NOTICES.md from AL-Starter ControlAddIn's LICENSE file.
# Usage: ./notices.sh <path to the starter's LICENSE>   (update-starter.sh calls this)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
LICENSE_FILE="${1:?usage: ./notices.sh <starter LICENSE file>}"
{
  cat <<'HEAD'
# Third-party notices

The BC Games code is licensed under the terms in [LICENSE](LICENSE).

The following files are copied unchanged from
[AL-Starter ControlAddIn](https://github.com/hougaard/AL-StarterControlAddIn)
(version in `src/ControlAddIn/STARTER_VERSION`) and are used under the license below:

- `src/ControlAddIn/js/height.js`
- `src/ControlAddIn/js/keyforwarder.js`
- `src/ControlAddIn/js/starter.js`
- `src/ControlAddIn/js/startup.js`
- `src/ControlAddIn/css/starter.css`

`.claude/skills/bc-game-control-addin/starter-guide.md` is a copy of the starter's
developer guide, under the same license.

---

HEAD
  cat "$LICENSE_FILE"
} > "$ROOT/THIRD-PARTY-NOTICES.md"
