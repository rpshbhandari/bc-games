# BC Games

Games that run inside Microsoft Dynamics 365 Business Central, each built as its own AL extension on top of [AL-Starter ControlAddIn](https://github.com/hougaard/AL-StarterControlAddIn) by Erik Hougaard (MIT).

## Layout

```
BC-Games/
├── games/                    one folder per game, each its own git repo
│   └── bc-2048-game/
├── _template/                game template (game layer only)
├── _vendor/
│   └── AL-StarterControlAddIn/   upstream starter (git submodule), never edited
├── .claude/skills/
│   └── bc-game-control-addin/    how Claude builds games here
├── docs/                     notes, screenshots, ideas
├── new-game.sh               creates a new game
├── update-starter.sh         pulls the starter and refreshes every game's plumbing
└── BC-Games.code-workspace   open in VS Code to see every game at once
```

## Git

This folder is a git repo for the workspace: template, scripts, skill and README. `games/` is ignored, because each game is its own repo. After cloning, fetch the starter:

```bash
git submodule update --init
```

## Games

| Game | Folder | Object IDs | Version | Notes |
|------|--------|-----------|---------|-------|
| 2048 | [games/bc-2048-game](games/bc-2048-game) | 50148–50155 | 1.1.0.0 | Keeps its original object names (`Game 2048 Host`, `Leaderboard 2048`) so existing installs upgrade cleanly |

## Adding a new game

```bash
./new-game.sh snake "Snake"
```

This creates `games/bc-snake-game` with:
- the starter's plumbing (height modes, BC shortcut forwarding, captions, resource loading), copied unchanged from `_vendor`
- a game layer: control add-in with `StartGame` / `PauseGame` / `ResumeGame` / `OnGameOver`, a sample playable game in `src/Game/js/game.js`, `Resources/html/game.html`, a captions codeunit, a host card page, a score table and a leaderboard FactBox
- a new app GUID and the next free block of 8 object IDs (scanned from every game's `app.json`)
- `git init`, and an entry in `BC-Games.code-workspace`

Then set `environmentName` in the game's `.vscode/launch.json`, download symbols, press F5, and add a row to the table above.

## Updating the starter

```bash
./update-starter.sh
```

Then review each game's `git diff` before committing.

## Conventions

- Folder: `bc-<slug>-game`. AL namespace: `RupeshBhandari.BCGames.<GameId>`. Object names start with the GameId.
- Starter files in `src/ControlAddIn/js`, `css` and `LICENSE-AL-Starter.txt` are never edited by hand.
- No user-visible text in HTML or JS. Every text is a Label in the game's captions codeunit.
- Built `.app` files, `.alpackages/` and `.snapshots/` stay out of git.
- Full rules: [.claude/skills/bc-game-control-addin/SKILL.md](.claude/skills/bc-game-control-addin/SKILL.md)
