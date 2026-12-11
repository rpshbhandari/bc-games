# BC Games

Games that run inside Microsoft Dynamics 365 Business Central, all in **one AL app**. Search for **BC Games** in Business Central to open the launcher.

| Game | Page | How it plays |
|------|------|--------------|
| 2048 | 80502 `Game 2048` | Slide and merge tiles to reach 2048. Arrow keys/WASD, Ctrl+Z or Undo to take back a move. |
| Warehouse Rush | 80503 `Warehouse Rush Game` | Real-time. Drive a forklift, pick shelf items, ship sales orders at the dock before they expire. Arrows/WASD, Space puts back an item. |
| Reconcile | 80504 `Reconcile Game` | Timed memory game. Match bank statement lines to ledger entries; look-alike amounts, streak multiplier, bigger boards each round. Mouse, or arrows + Space. |
| Posting Sprint | 80505 `Posting Sprint Game` | Reflex game on real debit/credit rules. Post falling journal lines to Debit (←/A) or Credit (→/D) before they land. |
| Cycle Count | 80506 `Cycle Count Game` | A bin opens for a moment: count the items (or only one kind) and type the number. |
| Due Date | 80507 `Due Date Game` | Rhythm game. Collect invoices with J/K/L the moment they reach the Today zone; overdue ones drain your cash. |
| Apply Entries | 80508 `Apply Entries Game` | Pick the open invoices that add up to exactly the payment received, against the clock. |

**New to a game? See [HOW-TO-PLAY.md](HOW-TO-PLAY.md)**, or press **How to Play** on the game's page in Business Central.

Every game saves scores per user in one table, shown on each game's **Top Scores** FactBox and on the launcher.

## Layout

```
BC-Games/                      the AL app (app.json is here)
├── app.json                   "BC Games", object IDs 80500–80800
├── src/
│   ├── ControlAddIn/          starter plumbing (unchanged copies), resources codeunit, STARTER_VERSION
│   ├── Core/                  BC Game enum, BC Game Score table, leaderboard, BC Games launcher page
│   └── Games/<GameId>/        per game: control add-in, page, captions codeunit, game.js, game.css
├── Resources/html/<slug>.html each game's markup (no visible text)
├── HOW-TO-PLAY.md             rules and tips for every game
├── _template/                 what new-game.sh copies (.al.tmpl so the compiler skips it)
├── new-game.sh                adds a game to the app
├── update-starter.sh          refreshes the starter plumbing from GitHub
├── notices.sh                 writes THIRD-PARTY-NOTICES.md (called by update-starter.sh)
├── .claude/skills/bc-game-control-addin/   how Claude builds games here
└── LICENSE, THIRD-PARTY-NOTICES.md
```

## Publishing

Open the **BC-Games folder** in VS Code, make sure `.vscode/launch.json` points at your sandbox (it is git-ignored, so create it with **AL: Go!** or copy one from another project), and press **F5** (or **Run → Start Debugging**). The launcher page, 80500, opens.

The app keeps the app ID of the earlier "BC 2048 Game" app, so publishing it **upgrades** that app: 2048 scores carry over into the shared score table.

## Adding a new game

```bash
./new-game.sh snake "Snake"
```

This creates `src/Games/Snake/` and `Resources/html/snake.html` from `_template` (a small playable sample game), takes the next free page and codeunit IDs, adds a `Snake` value to the `BC Game` enum, and adds a button to the launcher. Then write the game in `game.js`, add its texts to its captions codeunit (including the rules in `HowToPlayLbl`), add a section to `HOW-TO-PLAY.md` and a row to the table above.

## Updating the starter

The control add-in plumbing comes from [AL-Starter ControlAddIn](https://github.com/hougaard/AL-StarterControlAddIn).

```bash
./update-starter.sh
```

It fetches the latest version into a temporary folder, copies the plumbing into `src/ControlAddIn/`, records the version in `STARTER_VERSION`, and regenerates `THIRD-PARTY-NOTICES.md`. Review with `git diff` before committing.

## Conventions

- AL namespace `RupeshBhandari.BCGames` on every object.
- Files in `src/ControlAddIn/js` and `css/starter.css` are never edited by hand.
- No user-visible text in HTML or JS: every text is a Label in the game's captions codeunit.
- Never commit `.vscode/launch.json`: it holds your tenant ID.
- Full rules: [.claude/skills/bc-game-control-addin/SKILL.md](.claude/skills/bc-game-control-addin/SKILL.md)

## License

MIT, © 2026 Rupesh Bhandari (see `LICENSE`). The starter plumbing files are used under their own MIT license; see `THIRD-PARTY-NOTICES.md`, which must stay with them.
