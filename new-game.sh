#!/usr/bin/env bash
# Adds a new game to the BC Games app.
# Usage: ./new-game.sh <slug> "<Title>"     e.g. ./new-game.sh snake "Snake"
#
# Creates src/Games/<GameId>/ (control add-in, page, captions, game.js, game.css)
# and Resources/html/<slug>.html from _template, takes the next free page and
# codeunit IDs in 80500-80800, and registers the game in the "BC Game" enum
# and on the BC Games launcher page.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
SLUG="${1:?usage: ./new-game.sh <slug> \"<Title>\"}"
TITLE="${2:?usage: ./new-game.sh <slug> \"<Title>\"}"
GAME_ID="$(echo "$TITLE" | tr -cd '[:alnum:]')"
[[ "$GAME_ID" =~ ^[A-Za-z] ]] || GAME_ID="Game$GAME_ID"
DEST="$ROOT/src/Games/$GAME_ID"
HTML="$ROOT/Resources/html/$SLUG.html"
[ -e "$DEST" ] && { echo "Already exists: $DEST"; exit 1; }
[ -e "$HTML" ] && { echo "Already exists: $HTML"; exit 1; }

python3 - "$ROOT" "$SLUG" "$TITLE" "$GAME_ID" <<'PY'
import glob, os, re, sys, json
root, slug, title, game_id = sys.argv[1:]
src = os.path.join(root, "src")
al = {f: open(f).read() for f in glob.glob(os.path.join(src, "**", "*.al"), recursive=True)}
alltext = "\n".join(al.values())

r = json.load(open(os.path.join(root, "app.json")))["idRanges"][0]
def next_id(kind):
    used = [int(n) for n in re.findall(r"^%s (\d+) " % kind, alltext, re.M)]
    n = max(used + [r["from"] - 1]) + 1
    if n > r["to"]:
        sys.exit(f"No free {kind} ID left in {r['from']}-{r['to']}")
    return n
page_id, captions_id = next_id("page"), next_id("codeunit")

if re.search(r'"%s"' % re.escape(title), alltext.split('enum 80500')[1] if 'enum 80500' in alltext else ""):
    sys.exit(f'A game called "{title}" is already in the "BC Game" enum')

subs = {"__GAME_ID__": game_id, "__GAME_TITLE__": title, "__SLUG__": slug,
        "__PAGE_ID__": str(page_id), "__CAPTIONS_ID__": str(captions_id)}
def fill(text):
    for k, v in subs.items():
        text = text.replace(k, v)
    return text

tpl = os.path.join(root, "_template")
dest = os.path.join(src, "Games", game_id)
os.makedirs(dest)
out = {
    "AddIn.ControlAddIn.al.tmpl": f"{game_id}AddIn.ControlAddIn.al",
    "Captions.Codeunit.al.tmpl": f"{game_id}Captions.Codeunit.al",
    "Game.Page.al.tmpl": f"{game_id}.Page.al",
    "game.js": "game.js",
    "game.css": "game.css",
}
for t, name in out.items():
    open(os.path.join(dest, name), "w").write(fill(open(os.path.join(tpl, t)).read()))
open(os.path.join(root, "Resources", "html", f"{slug}.html"), "w").write(fill(open(os.path.join(tpl, "game.html")).read()))

# Register in the enum (next ordinal) and on the launcher page
enum_file = os.path.join(src, "Core", "BCGame.Enum.al")
e = open(enum_file).read()
ordinal = max(int(n) for n in re.findall(r"value\((\d+);", e)) + 1
e = e.replace("    // new-game.sh: enum values above this line",
              f"    value({ordinal}; \"{title}\") {{ Caption = '{title}'; }}\n    // new-game.sh: enum values above this line")
open(enum_file, "w").write(e)

launcher = os.path.join(src, "Core", "BCGames.Page.al")
p = open(launcher).read()
p = p.replace("            // new-game.sh: actions above this line",
f"""            action(Play{game_id})
            {{
                Caption = '{title}';
                Image = NewItem;
                ApplicationArea = All;
                RunObject = page "{title} Game";
            }}
            // new-game.sh: actions above this line""")
p = p.replace("                // new-game.sh: actionrefs above this line",
f"""                actionref(Play{game_id}_Promoted; Play{game_id}) {{ }}
                // new-game.sh: actionrefs above this line""")
open(launcher, "w").write(p)
print(f"Added {title}: page {page_id}, captions codeunit {captions_id}, enum value {ordinal}")
PY

echo "  Files: src/Games/$GAME_ID/ and Resources/html/$SLUG.html"
echo "  Next: write the game in src/Games/$GAME_ID/game.js, add a tooltip to its launcher action, add a README row"
