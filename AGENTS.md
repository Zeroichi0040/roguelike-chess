# Agent guide

A small chess variant in the browser, growing toward a roguelike. The roguelike design is in `DESIGN.md`: build only what it marks as decided, and ask the owner before inventing the rest.

## How the owner likes to work
- Explain the plan first and wait for a "go" before building.
- When asked to, restate the request in your own words to confirm it.
- No AI attribution in commits or pull requests: no `Co-Authored-By` lines, session links or "Generated with" footers.
- Commit as the owner: name `Zeroichi0040`, email `187174409+Zeroichi0040@users.noreply.github.com` (set with `git config user.name` and `git config user.email`). Never use a personal email: the owner's GitHub blocks pushes that expose it.

## Rules of the game (intentional, do not "fix" toward normal chess)
- Board is 3 wide, 6 tall. White at the bottom, moves first.

      . k .
      p p p
      . . .
      . . .
      P P P
      . K .

- For now the owner plays both sides, with no computer opponent. `DESIGN.md` plans a computer or second human for Black.
- Kings move one square any direction. No check or checkmate; kings may stand side by side.
- A game is won by capturing the king, or by getting a pawn to the far row first (row 1 for White, row 6 for Black). The pawn stays a pawn.
- Pawns move one square forward, capture diagonally forward. No double step, no en passant.
- No promotion. A promotion "upgrade" is planned later as a roguelike mechanic; ask before building it.
- Draw when only kings are left on the board. A side with no legal move is also a draw.
- Win and draw conditions are the `RULES` list in `rules.js` (the first rule that answers ends the game). Change or add conditions there, not in the UI.
- The owner chose "only kings left" for the draw, not "no pawns left". They differ once other pieces exist.

## Preparation phase
Before every game White arranges, then Black (the owner does both), each against a countdown (default 30 s, editable, saved in the browser).
- A side may place pieces only in its own two rows (Black rows 1-2, White rows 5-6). The two middle rows are off-limits. Pieces may be left undeployed (roster: 1 king, 3 pawns each).
- The king is mandatory: Ready stays disabled without one, and on timeout it is auto-placed.
- Troop cards sit under the board: name in the top 20%, icon in the bottom 80%. They grow on hover and stay highlighted when selected. A selected card shows a see-through preview on the hovered cell, red when invalid. Right-click removes a piece (on touch: tap a piece with no card selected).
- Clear all empties the side that is arranging. The layout a round started with is restored automatically for the next game (kept in localStorage).
- The roster is the `PIECES` table in `rules.js`. Today it holds only the king and the pawn.

## Adding a piece
Add an entry to `PIECES` in `rules.js` (name, icon, count, `moves`) and make sure `assets/pieces/white-<icon>.svg` and `black-<icon>.svg` exist (the queen, rook, bishop and knight icons are already there). The troop card, layout check, icon bundling and move highlights all follow from that entry. Then add a test, and ask the owner if the new piece should change any win or draw rule.

## Controls (during play)
Click-to-move, drag and drop (mouse and touch), keyboard, right-click highlights and right-drag arrows, sliding animation, undo, restart. No sound (the owner removed it).

## Files
- `src/rules.js`: pure game logic, no DOM: board size (`ROWS`, `COLS`), the `PIECES` table, win and draw `RULES`, and game functions (`newGame`, `playMove`, `undoMove`)
- `src/ui.js`: preparation phase, input, rendering. It holds one `game` object and calls into `rules.js`
- `src/index.html`, `src/style.css`: page
- `assets/`: piece images (SVG, generated with GPT for the owner). Only kings and pawns are used so far
- `build.py`: packs everything into `mini-chess.html` (generated, never edit by hand)
- `index.html` (repo root): a two-line redirect to `mini-chess.html`, so a GitHub Pages site opens the game at its root URL. Keep it as is
- `tests/test_game.py`: browser tests

## Build and test
    python3 build.py
    pip install playwright && playwright install chromium   # first time only
    python3 tests/test_game.py

Rebuild, test and commit `mini-chess.html` along with every source change.

## Constraints
- `mini-chess.html` must work offline: no links to external scripts, fonts or images.
- Board size and the setup zones come from `ROWS`, `COLS` and `SETUP_ROWS` at the top of `rules.js`. The page, CSS, arrows and title follow from them. The classic layout assumes a king and pawns. The docs describe the default 3x6 game.
- Keep `rules.js` free of the DOM and of globals: pass the board or game in. Anything Undo must restore goes into `snapshot()`.
- The project is MIT licensed and fully independent: no third-party assets, and no credits or license text in the game. Do not add borrowed assets.
