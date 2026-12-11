#!/usr/bin/env bash
# Fetches the latest AL-Starter ControlAddIn into a temporary folder and copies
# its plumbing into src/ControlAddIn. Review with `git diff` before committing.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

git clone -q --depth 1 https://github.com/hougaard/AL-StarterControlAddIn "$TMP/starter"
SHA="$(git -C "$TMP/starter" rev-parse HEAD)"

cp "$TMP"/starter/src/ControlAddIn/js/{height,keyforwarder,starter,startup}.js "$ROOT/src/ControlAddIn/js/"
cp "$TMP"/starter/src/ControlAddIn/css/starter.css "$ROOT/src/ControlAddIn/css/"
printf 'https://github.com/hougaard/AL-StarterControlAddIn %s\n' "$SHA" > "$ROOT/src/ControlAddIn/STARTER_VERSION"
"$ROOT/notices.sh" "$TMP/starter/LICENSE"

# Keep the copy of the starter's developer guide in step
python3 - "$TMP/starter/.claude/skills/al-controladdin-starter/SKILL.md" "$SHA" "$ROOT/.claude/skills/bc-game-control-addin/starter-guide.md" <<'PY'
import re, sys
src, sha, dst = sys.argv[1:]
s = re.sub(r"\A---\n.*?\n---\n", "", open(src).read(), flags=re.S)
hdr = f"<!-- Copied from https://github.com/hougaard/AL-StarterControlAddIn (commit {sha}), MIT License, (c) 2026 Erik Hougaard; see THIRD-PARTY-NOTICES.md. Paths in it refer to that repository, not this app. -->\n\n"
open(dst, "w").write(hdr + s.lstrip())
PY

echo "Starter now at ${SHA:0:7}. Review with: git -C \"$ROOT\" diff"
