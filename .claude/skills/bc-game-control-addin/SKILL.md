---
name: bc-game-control-addin
description: Build or change a game that runs inside Business Central as an AL control add-in, in the BC-Games workspace. Use for any new game, any change to a game's controladdin object, its JavaScript, HTML, CSS, host page, captions or leaderboard, and for game problems such as keys not reaching the game, arrow keys scrolling the page, Alt+Q or Esc misbehaving, wrong add-in height, blurry canvas, the game running on after focus is lost, or untranslated text. Use it even when the user only says "make a game" or names a game without mentioning control add-ins.
---

# BC games on the starter control add-in

Every game in `games/` is its own AL app built on **AL-Starter ControlAddIn** by Erik Hougaard (MIT), kept unmodified in `_vendor/AL-StarterControlAddIn/`. The starter solves the plumbing (height, shortcut forwarding, captions, loading content); this skill adds what games need on top.

**Read the starter's own guide first** for the plumbing rules: `_vendor/AL-StarterControlAddIn/.claude/skills/al-controladdin-starter/SKILL.md`. Everything there applies, with the path differences below. This file covers only the game layer and where BC-Games differs.

## Workspace layout

| Path | What it is |
| --- | --- |
| `_vendor/AL-StarterControlAddIn/` | Upstream starter, a git submodule of BC-Games. Never edit; update with `update-starter.sh`. |
| BC-Games repo | Tracks the workspace (template, scripts, skill, README). `games/` is ignored: each game is its own repo. |
| `_template/` | What `new-game.sh` copies. Placeholders: `__GAME_ID__`, `__GAME_TITLE__`, `__APP_ID__`, `__ID_FROM__`, `__ID_NEXT__`, `__ID_TO__`. |
| `new-game.sh` | Creates `games/bc-<slug>-game`, copies the starter's plumbing files from `_vendor`, fills placeholders, reserves the next free block of 8 object IDs. |
| `notices.sh` | Writes a game's `THIRD-PARTY-NOTICES.md` from the starter's license. Called by `new-game.sh` and `update-starter.sh`. |
| `update-starter.sh` | Pulls the starter and copies its plumbing into every game built on it. Review each game's `git diff` afterwards. |
| `games/bc-<slug>-game/` | One app per game, each its own git repo. |

Start every new game with `./new-game.sh <slug> "<Title>"`. Do not hand-copy the template.

### Inside a game

| Path | Owner | Rule |
| --- | --- | --- |
| `src/ControlAddIn/js/{height,keyforwarder,starter,startup}.js`, `css/starter.css` | Starter | Byte-identical to `_vendor`. Do not edit; an update replaces them. |
| `LICENSE` | Game | MIT, © Rupesh Bhandari. Covers the game's own code. |
| `THIRD-PARTY-NOTICES.md` | Generated | Starter's MIT notice, scoped to the starter files. Written by `notices.sh`; required by the starter's license, never delete. Keep it `.md`: a `.txt` in the project makes the compiler warn AL1025. |
| `src/ControlAddIn/<Game>AddIn.ControlAddIn.al` | Game | The contract: starter members plus game procedures/events. |
| `src/ControlAddIn/<Game>Resources.Codeunit.al` | Game | Starter's resource reader, renamed. |
| `src/Game/js/game.js` | Game | The game. Binds the game procedures at its bottom. |
| `src/Game/css/game.css` | Game | Game styles. |
| `src/Game/<Game>Captions.Codeunit.al` | Game | Every user-visible text. |
| `src/Game/<Game>Host.Page.al`, `<Game>Score.Table.al`, `<Game>Leaderboard.Page.al` | Game | Host card, scores, FactBox. |
| `Resources/html/game.html` | Game | Markup only; no visible text. |

**Difference from upstream:** the starter's guide says to bind new procedures at the bottom of `starter.js`. Here they go at the bottom of `game.js`, so `starter.js` stays identical to upstream and can be refreshed.

### Never commit `launch.json`

`.vscode/launch.json` holds the developer's tenant ID and sandbox name. Every game's `.gitignore` excludes it (the template's does too); `new-game.sh` still copies a starter `launch.json` for local use. Never `git add -f` it, and check `git status` before committing a game.

### Naming and IDs

- Namespace `RupeshBhandari.BCGames.<GameId>` on every `.al` file. Object names start with the GameId (`"Snake AddIn"`, `"Snake Score"`); two games installed together must not share names.
- Stay inside the game's `idRanges`. Object types number separately, so the template uses `__ID_FROM__` for the table, host page and resources codeunit, and `__ID_NEXT__` for the leaderboard page and captions codeunit.
- All games share the ID pool **80500–80800**. Each game gets a block of 8; 2048 has 80500–80507. Never reuse another game's range. `new-game.sh` picks the next free block from every `games/*/app.json` and refuses once the pool is full; add the game to the table in `README.md`.
- Don't renumber a published game unless the user asks: a table that changes number loses its data (with `ForceSync`) or blocks the upgrade.

## The game contract

Starter members stay as they are. The template adds:

| Member | Direction | Use |
| --- | --- | --- |
| `procedure StartGame(Settings: JsonObject)` | AL → JS | New round. AL passes what it owns: best score, level, saved state, difficulty. |
| `procedure PauseGame()` / `ResumeGame()` | AL → JS | From page actions. |
| `event OnGameOver(Result: JsonObject)` | JS → AL | Once per round, with `{ "score": n, ... }`. AL stores it. |
| `event OnMessage(Name, Data)` | JS → AL | Everything else, e.g. the Play again button (`data-message="new-game"`). |

Order in `OnControlReady`: set `AddInReady`, `SetCaptions`, `SetHtml(game.html)`, height, then `StartGame`. `StartGame` must come after `SetHtml` because `game.js` looks up its elements when a round starts. Any other path that calls the add-in (actions, `OnOpenPage`) checks `AddInReady` first.

Add a typed event (like `OnLevelComplete(Level: Integer; Score: Integer)`) when AL acts on the data; use `OnMessage` for simple signals. The `InvokeExtensibilityMethod` array must match the event's parameters in number and order.

## Game rules

### Talk to AL rarely

Each `InvokeExtensibilityMethod` call is a server round trip. Raise events for round-level moments (game over, level done, save point), never per frame, per move or per score change. Keep the live score in JS and send it at the end.

AL is the source of truth for anything that must survive: scores, unlocks, saved games. JS state is lost whenever the page closes or BC recreates the control.

### One loop, cancelled on every start

- Use `requestAnimationFrame`, not `setInterval`. Cap the frame delta (the template uses 0.1 s), or a background tab or debugger pause turns into a huge jump.
- `start()` cancels any running frame before it begins. BC can recreate the control (the startup script runs again, AL sends everything again), and a second `StartGame` must not leave two loops running.
- Turn-based games (2048, puzzles) need no loop: update on input and render once.

### Focus and keys

The add-in is an iframe and only gets keys while it has focus.

- Give the game container `tabindex="0"` and call `.focus()` when play starts. Show a "click to play" overlay until then. Clicking a BC action moves focus out, so expect that after any action.
- On window `blur` and on `visibilitychange` to hidden, **pause**. Otherwise the clock runs while the user is typing elsewhere on the page.
- `preventDefault()` every key the game uses. Without it, arrow keys and Space scroll `#controlAddIn`.
- Esc: if the game uses it (pause, close a popup), `preventDefault()` it; the key forwarder then won't close the BC page. If the game doesn't handle it, let it through.
- Don't use F1–F12 or Alt+letter/digit as game keys; the forwarder sends them to BC. If a game really needs one, return `null` for it in `classify`, and note that local change in the game's README, because it breaks the "identical to upstream" rule.
- Arrow keys, WASD, Space, Enter, letters without Alt and P are free for the game.
- Bind `document`/`window` listeners once (a flag on `window`). For elements inside the content, **assign** handlers in `start()` (`el.onclick = …`), never `addEventListener`: `SetHtml` replaces the elements, but New Game and Play again call `StartGame` again on the *same* elements, and added listeners stack (one Undo click undoing three moves).

### Drawing

- **Canvas:** size the canvas backing store to `clientWidth/Height × devicePixelRatio` and `setTransform(ratio, …)`, or it is blurry on high-DPI screens. Resize with a `ResizeObserver` on the stage. `FillParent` changes the frame's height after the first paint, and a window `resize` listener alone can miss that.
- **DOM/CSS games** (grids, cards, tiles) are fine and often simpler. Use CSS transitions and transforms, not layout properties, for movement.
- Read colours from CSS custom properties on the game element, so styling stays in `game.css`.
- No CDNs or external URLs. The add-in must work behind customer firewalls; ship every asset in `Resources/` or as a script in the `Scripts` list.

### Text

Every word a player reads (HUD labels, overlay titles, button text, help line, "You scored %1") is a Label in the captions codeunit. In HTML use `data-caption`. In JS use `StarterAddIn.caption('key', values…)`. Numbers and scores written with `textContent` are not captions.

### Height

- Host page is a `Card` with the add-in as main content and a leaderboard FactBox: `FillParent(10)`, then adjust the offset in the browser.
- A full-screen game with all controls in the HTML can use `UserControlHost`. That page type has no actions or FactBoxes, so New Game, Pause and the leaderboard must live in the HTML.
- A fixed-size board that looks wrong when stretched: `SetHeight(px)`, and centre the board with CSS.

### Scores

Use the template's `Score` table with `GetBestScore()` (filtered to the current user) and `AddScore()`. Don't sort the whole table and take the first row as "your best": that's the global best. After `OnGameOver`, refresh the FactBox with `CurrPage.TopScores.Page.Update(false)`.

Any table that stores a user ID needs `DataClassification = EndUserIdentifiableInformation` on that field.

## Building a new game, step by step

1. `./new-game.sh <slug> "<Title>"`. Set `environmentName` in `.vscode/launch.json` and add the README row.
2. Design the contract first: what AL sends in `StartGame` settings and what each event returns. Update the `controladdin`, the bindings at the bottom of `game.js`, and the host page together.
3. Replace the sample game in `game.js` (`update`, `render`, `MOVE_KEYS`, the round rules) and its markup in `game.html`. Keep the structure: `start/run/pause/resume/end`, `bindOnce`, focus overlay, resize handling.
4. Add a Label to the captions codeunit for every new text.
5. Check your work (below).

## Moving an existing game onto the starter

`games/bc-2048-game` was migrated this way (version 1.1.0.0); use it as the worked example of a turn-based game. A game written before this setup usually has its own add-in, visible text in JS, no `RecreateScript`, and sometimes a "best score" that is really the global best. To migrate one:

1. Copy the starter plumbing files from `_vendor` into `src/ControlAddIn/`. Add `"resourceFolders": ["Resources"]` to `app.json`.
2. Rewrite its `controladdin` like the template's: starter members, the game's own procedures and events, and its script added to `Scripts`.
3. Move its markup into `Resources/html/game.html` and its text into a captions codeunit. Replace its startup script with the starter's, and bind its procedures at the bottom of its game script.
4. Keep object IDs, table and field numbers as they are, so installed data survives. Keep existing table and page names too (2048 did), so the upgrade has nothing to reconcile. Renumbering is never safe.
5. Bump the app version.

## Checking your work

What can be checked here:

- **Placeholders gone:** `grep -rn '__[A-Z_]*__' games/<game> --include='*.al' --include='*.js' --include='*.json' --include='*.html'` finds nothing.
- **Plumbing untouched:** `diff -r _vendor/AL-StarterControlAddIn/src/ControlAddIn/js games/<game>/src/ControlAddIn/js` and the same for `css/` show no differences.
- **Paths:** every path in `Scripts`, `StartupScript`, `RecreateScript` and `StyleSheets` exists relative to the game folder.
- **Captions:** every `data-caption*` value and `caption('…')` key has a matching `Captions.Add`.
- **Contract:** each `procedure` in the `controladdin` has a `window.<Name> =` binding, and each `InvokeExtensibilityMethod('<Event>'` has a matching `event`.
- **IDs:** every object number is inside the game's `idRanges`, and that range is inside 80500–80800.

- **JS syntax:** macOS ships JavaScriptCore, so this works without node:
  `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -e "checkSyntax('src/Game/js/game.js')"`

- **Compile:** no system .NET is installed, but the AL extension's own .NET runtime runs the compiler. From BC-Games, for game `<g>` (2048's `.alpackages` work for any game on the same BC version):
  ```bash
  "$HOME/Library/Application Support/Code/User/globalStorage/ms-dotnettools.vscode-dotnet-runtime/.dotnet/10.0.16~arm64~aspnetcore/dotnet" \
    "$HOME/.vscode/extensions/ms-dynamics-smb.al-18.1.2842859/bin/alc.dll" \
    /project:"$PWD/games/<g>" /packagecachepath:"$PWD/games/bc-2048-game/.alpackages" /out:<scratch dir>/<g>.app
  ```
  Write `/out` outside the game folder. The version numbers in both paths change when VS Code updates; find the current ones with `ls` if the command fails. Expect zero errors and zero warnings.

What needs a live sandbox: height and fill offset, focus and key behaviour, Alt+Q/Esc forwarding, and how the game feels. Unless you've published and played it, say so, and tell the user what to try: open the page, click to play, use the controls, click a page action and check the game pauses, press Alt+Q while playing, resize the window, and finish a round to see the score in the FactBox. If a change doesn't show up after publishing, reload with the cache bypassed.
