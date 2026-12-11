---
name: bc-game-control-addin
description: Build or change a game that runs inside Business Central as an AL control add-in, in the BC Games app. Use for any new game, any change to a game's controladdin object, its JavaScript, HTML, CSS, host page, captions or leaderboard, and for game problems such as keys not reaching the game, arrow keys scrolling the page, Alt+Q or Esc misbehaving, wrong add-in height, blurry canvas, the game running on after focus is lost, or untranslated text. Use it even when the user only says "make a game" or names a game without mentioning control add-ins.
---

# BC Games: games inside Business Central on the starter control add-in

BC Games is **one AL app** (the BC-Games folder, `app.json` at the root) that holds every game. Each game is a control add-in built on **AL-Starter ControlAddIn** by Erik Hougaard (MIT), whose plumbing files are copied unchanged into `src/ControlAddIn/`.

**Read the starter's own guide first** for the plumbing rules: [starter-guide.md](starter-guide.md) (a copy of the upstream guide; its paths refer to the starter repository). Everything there applies, with the differences below. This file covers the app layout and the game layer.

## App layout

| Path | What it is | Rule |
| --- | --- | --- |
| `app.json` | "BC Games", object IDs 80500–80800. Keeps the app ID of the old "BC 2048 Game" app so it upgraded that install. | Never change the `id`. |
| `src/ControlAddIn/js/{height,keyforwarder,starter,startup}.js`, `css/starter.css` | Starter plumbing, shared by every game's add-in | Identical to upstream. Never edit; `update-starter.sh` replaces them. |
| `src/ControlAddIn/STARTER_VERSION` | Upstream URL and commit of the copied plumbing | Written by `update-starter.sh`. |
| `src/ControlAddIn/BCGamesResources.Codeunit.al` | codeunit 80500, reads `Resources/` | Shared. |
| `src/Core/BCGame.Enum.al` | enum 80500 `"BC Game"`, one value per game | `new-game.sh` adds values above the marker comment. |
| `src/Core/BCGameScore.Table.al` | table 80500, scores of all games | See Scores. |
| `src/Core/BCGameLeaderboard.Page.al` | page 80501, ListPart used by every game and the launcher | |
| `src/Core/BCGames.Page.al` | page 80500 `"BC Games"`, the launcher and startup page | `new-game.sh` adds actions above the marker comments. |
| `src/Games/<GameId>/` | `<GameId>AddIn.ControlAddIn.al`, `<GameId>.Page.al`, `<GameId>Captions.Codeunit.al`, `game.js`, `game.css` | One folder per game. |
| `Resources/html/<slug>.html` | The game's markup | No visible text. |
| `_template/` | What `new-game.sh` copies. AL files end in `.al.tmpl` so the compiler skips them. Placeholders: `__GAME_ID__`, `__GAME_TITLE__`, `__SLUG__`, `__PAGE_ID__`, `__CAPTIONS_ID__`. | Keep `.tmpl`: any `.al` under the app folder is compiled. |
| `new-game.sh`, `update-starter.sh`, `notices.sh` | Add a game; refresh the plumbing from GitHub; write `THIRD-PARTY-NOTICES.md` | |
| `LICENSE` | MIT, © Rupesh Bhandari, covers the app's own code | |
| `THIRD-PARTY-NOTICES.md` | The starter's MIT notice, scoped to the plumbing files | Required by the starter's license; never delete. Keep notice files `.md`: a `.txt` in the app makes the compiler warn AL1025. |

Nothing else with `.al` files may live under the BC-Games folder (no clones of other AL repos, no old apps): the compiler builds every `.al` file in the folder tree.

**Difference from upstream:** the starter's guide says to bind new procedures at the bottom of `starter.js`. Here they go at the bottom of each game's `game.js`, so `starter.js` stays identical to upstream. Each add-in is its own iframe, so every game can call its module `window.Game`.

### Naming and IDs

- Namespace `RupeshBhandari.BCGames` on every `.al` file.
- Per game: control add-in `"<GameId> AddIn"`, page `"<Title> Game"` (2048's is `"Game 2048"`), codeunit `"<GameId> Captions"`, enum value `"<Title>"`.
- All objects number from 80500 up, inside `app.json`'s range 80500–80800. Object types number separately. `new-game.sh` takes the next free page and codeunit IDs.
- Don't renumber an object that has been published unless the user asks: a table that changes number loses its data.

### Never commit `.vscode/launch.json`

It holds the developer's tenant ID and sandbox name, and `.gitignore` excludes it. Never `git add -f` it, and check `git status` before committing.

## The game contract

Each game's `controladdin` has the starter members plus:

| Member | Direction | Use |
| --- | --- | --- |
| `procedure StartGame(Settings: JsonObject)` | AL → JS | New round. AL passes what it owns: `{ "bestScore": n }`, later maybe level or difficulty. |
| `procedure PauseGame()` / `ResumeGame()` | AL → JS | From page actions. (2048 has `Undo()` instead.) |
| `event OnGameOver(Result: JsonObject)` | JS → AL | Once per round, `{ "score": n, ... }`. The page stores it with `AddResult`. |
| `event OnMessage(Name, Data)` | JS → AL | Everything else, e.g. the Play again button (`data-message="new-game"`). |

Order in `OnControlReady`: set `AddInReady`, `SetCaptions`, `SetHtml(Resources.GetText('html/<slug>.html'))`, height, then `StartGame`. `StartGame` must come after `SetHtml` because `game.js` looks up its elements when a round starts. Any other path that calls the add-in (actions, `OnOpenPage`) checks `AddInReady` first.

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
- Don't use F1–F12 or Alt+letter/digit as game keys; the forwarder sends them to BC. If a game really needs one, return `null` for it in `classify`, and note that local change in the README, because it breaks the "identical to upstream" rule and `update-starter.sh` will overwrite it.
- Arrow keys, WASD, Space, Enter, letters without Alt and P are free for the game.
- Bind `document`/`window` listeners once (a flag on `window`). For elements inside the content, **assign** handlers in `start()` (`el.onclick = …`), never `addEventListener`: `SetHtml` replaces the elements, but New Game and Play again call `StartGame` again on the *same* elements, and added listeners stack (one Undo click undoing three moves).

### Drawing

- **Canvas:** size the canvas backing store to `clientWidth/Height × devicePixelRatio` and `setTransform(ratio, …)`, or it is blurry on high-DPI screens. Resize with a `ResizeObserver` on the stage. `FillParent` changes the frame's height after the first paint, and a window `resize` listener alone can miss that.
- **DOM/CSS games** (grids, cards, tiles) are fine and often simpler. Use CSS transitions and transforms, not layout properties, for movement.
- Read colours from CSS custom properties on the game element, so styling stays in `game.css`.
- No CDNs or external URLs. The add-in must work behind customer firewalls; ship every asset in `Resources/` or as a script in the `Scripts` list.

### Text

Every game page has a **How to Play** action that shows `Captions.HowToPlay()` in a `Message`. Write the rules in the captions codeunit's `HowToPlayLbl`: goal, numbered steps for the controls, how points and losing work, one tip. In that label `\` is a line break, and `%` or `#` must not appear (a `Message` reads them as fields). Keep it under about 900 characters, and put the longer version, with a "what's on the screen" table if the game has a map or symbols, in `HOW-TO-PLAY.md`. Players who don't already know the genre must be able to play from these alone.

Every word a player reads (HUD labels, overlay titles, button text, help line, "You scored %1") is a Label in the captions codeunit. In HTML use `data-caption`. In JS use `StarterAddIn.caption('key', values…)`. Numbers and scores written with `textContent` are not captions.

### Height

- Host page is a `Card` with the add-in as main content and a leaderboard FactBox: `FillParent(10)`, then adjust the offset in the browser.
- A full-screen game with all controls in the HTML can use `UserControlHost`. That page type has no actions or FactBoxes, so New Game, Pause and the leaderboard must live in the HTML.
- A fixed-size board that looks wrong when stretched: `SetHeight(px)`, and centre the board with CSS.

### Scores

All games share table 80500 `"BC Game Score"` (Game enum, User ID, Score, Detail, Played At). In the game's page use `GameScore.GetBestScore(Enum::"BC Game"::"<Title>")` (the current user's best in that game) and `GameScore.AddResult(Enum::"BC Game"::"<Title>", Result, '<detailKey>')`, where `<detailKey>` names a number in the `OnGameOver` result worth keeping (2048 `maxTile`, Warehouse Rush `shipped`) or is `''`. Don't sort the whole table and take the first row as "your best": that's the global best. After `OnGameOver`, refresh the FactBox with `CurrPage.TopScores.Page.Update(false)`; the part's `SubPageView` filters it to the game.

Fields 1–5 of the table are the old `Leaderboard 2048` fields, kept so installed 2048 scores carried over. Never renumber a field or a `"BC Game"` enum ordinal: stored scores depend on both.

## Adding a game, step by step

1. `./new-game.sh <slug> "<Title>"`. It creates the game folder and HTML, takes IDs, and registers the game in the enum and on the launcher.
2. Design the contract: what AL sends in `StartGame` settings and what `OnGameOver` returns. Update the `controladdin`, the bindings at the bottom of `game.js`, and the page together. Set the `AddResult` detail key if the result has a number worth keeping.
3. Replace the sample game in `game.js` (`update`, `render`, `MOVE_KEYS`, the round rules) and the markup in `Resources/html/<slug>.html`. Keep the structure: `start/run/pause/resume/end`, `bindOnce`, assigned element handlers, focus overlay, resize handling.
4. Add a Label to the game's captions codeunit for every new text, write the rules in `HowToPlayLbl`, add the game's section to `HOW-TO-PLAY.md`, and give its launcher action in `BCGames.Page.al` a ToolTip and a fitting Image.
5. Add a row to the games table in `README.md`, then check your work.

## Checking your work

What can be checked here (run from the BC-Games folder):

- **Compile:** no system .NET is installed, but the AL extension's own .NET runtime runs the compiler:
  ```bash
  "$HOME/Library/Application Support/Code/User/globalStorage/ms-dotnettools.vscode-dotnet-runtime/.dotnet/10.0.16~arm64~aspnetcore/dotnet" \
    "$HOME/.vscode/extensions/ms-dynamics-smb.al-18.1.2842859/bin/alc.dll" \
    /project:"$PWD" /packagecachepath:"$PWD/.alpackages" /out:<scratch dir>/bcgames.app
  ```
  Write `/out` outside the app folder. The version numbers in both paths change when VS Code updates; find the current ones with `ls` if the command fails. Expect zero errors and zero warnings.
- **JS syntax:** macOS ships JavaScriptCore: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -e "checkSyntax('src/Games/<GameId>/game.js')"`.
- **Headless play-test:** load `game.js` in `jsc` after a small stand-in for `document`, `window`, `requestAnimationFrame` and `Microsoft.Dynamics.NAV.InvokeExtensibilityMethod`, drive it with key events and frames, and assert on the HUD, overlay and `OnGameOver` calls. This catches rule bugs, stacked listeners and double `OnGameOver` calls without a sandbox.
- **Captions:** every `data-caption*` value in the game's HTML and every `caption('…')` key in its `game.js` has a matching `Captions.Add` in its captions codeunit, and none is unused.
- **Contract:** each `procedure` in the game's `controladdin` has a `window.<Name> =` binding, and each `InvokeExtensibilityMethod('<Event>'` has a matching `event`.
- **Paths and IDs:** every path in `Scripts`, `StartupScript`, `RecreateScript` and `StyleSheets` exists; object numbers are unique per type and inside 80500–80800.

What needs a live sandbox: height and fill offset, focus and key behaviour, Alt+Q/Esc forwarding, and how the game feels. Unless you've published and played it, say so, and tell the user what to try: open **BC Games**, start the game, use the controls, click a page action and check the game pauses, press Alt+Q while playing, resize the window, and finish a round to see the score in Top Scores. If a change doesn't show up after publishing, reload with the cache bypassed.
