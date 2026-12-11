#!/usr/bin/env bash
# Create a new BC game from _template.
# Usage: ./new-game.sh <slug> "<Title>"     e.g. ./new-game.sh snake "Snake"
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
SLUG="${1:?usage: ./new-game.sh <slug> \"<Title>\"}"
TITLE="${2:?usage: ./new-game.sh <slug> \"<Title>\"}"
BLOCK=8         # object IDs reserved per game
POOL_FROM=80500 # all BC games share this ID pool
POOL_TO=80800

DEST="$ROOT/games/bc-$SLUG-game"
[ -e "$DEST" ] && { echo "Already exists: $DEST"; exit 1; }

# Next free ID block = highest "to" across all games + 1
FROM=$(python3 - "$ROOT/games" "$POOL_FROM" <<'PY'
import json, sys, glob, os
hi = int(sys.argv[2]) - 1
for f in glob.glob(os.path.join(sys.argv[1], "*", "app.json")):
    with open(f, encoding="utf-8-sig") as fh:
        for r in json.load(fh).get("idRanges", []):
            hi = max(hi, r["to"])
print(hi + 1)
PY
)
TO=$((FROM + BLOCK - 1))
[ "$TO" -le "$POOL_TO" ] || { echo "ID pool $POOL_FROM-$POOL_TO is full (next block would be $FROM-$TO)"; exit 1; }
GAME_ID="$(echo "$TITLE" | tr -cd '[:alnum:]')"
APP_ID="$(uuidgen | tr '[:upper:]' '[:lower:]')"

VENDOR="$ROOT/_vendor/AL-StarterControlAddIn/src/ControlAddIn"
[ -d "$VENDOR" ] || { echo "Missing $VENDOR - run: git submodule update --init"; exit 1; }

cp -R "$ROOT/_template" "$DEST"

# Starter plumbing, unchanged from upstream
mkdir -p "$DEST/src/ControlAddIn/js" "$DEST/src/ControlAddIn/css"
cp "$VENDOR"/js/{height,keyforwarder,starter,startup}.js "$DEST/src/ControlAddIn/js/"
cp "$VENDOR"/css/starter.css "$DEST/src/ControlAddIn/css/"
"$ROOT/notices.sh" "$DEST"

# Rename files named after the game
find "$DEST" -depth -name '*__GAME_ID__*' | while read -r f; do
  mv "$f" "$(dirname "$f")/$(basename "$f" | sed "s/__GAME_ID__/$GAME_ID/g")"
done

# Fill placeholders (the starter's own files contain none)
find "$DEST" -type f \( -name '*.al' -o -name '*.json' -o -name '*.html' -o -path '*/src/Game/*' \) -print0 |
  xargs -0 sed -i '' \
    -e "s/__APP_ID__/$APP_ID/g" \
    -e "s/__GAME_TITLE__/$TITLE/g" \
    -e "s/__GAME_ID__/$GAME_ID/g" \
    -e "s/__ID_FROM__/$FROM/g" \
    -e "s/__ID_NEXT__/$((FROM + 1))/g" \
    -e "s/__ID_TO__/$TO/g"

git -C "$DEST" init -q

# Add the game to the VS Code workspace
python3 - "$ROOT/BC-Games.code-workspace" "games/bc-$SLUG-game" "$TITLE" <<'PY2'
import json, sys
path, folder, name = sys.argv[1:]
ws = json.load(open(path))
games = [f for f in ws["folders"] if f["path"].startswith("games/")]
rest = [f for f in ws["folders"] if not f["path"].startswith("games/")]
ws["folders"] = games + [{"path": folder, "name": name}] + rest
json.dump(ws, open(path, "w"), indent=2)
PY2

echo "Created $DEST"
echo "  Object IDs: $FROM-$TO"
echo "  Next: set environmentName in .vscode/launch.json, download symbols, add a row to the README games table"
