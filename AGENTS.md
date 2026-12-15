# Agent guide

A small chess variant in the browser. The repo name suggests it will grow toward a roguelike; no roguelike rules are defined yet, so ask before inventing any.

## How the owner likes to work
- Explain the plan first and wait for a "go" before building.
- When asked to, restate the request in your own words to confirm it.
- No AI attribution in commits or pull requests: no `Co-Authored-By` lines, session links or "Generated with" footers.

## Rules of the game (intentional, do not "fix" toward normal chess)
- Board is 3 wide, 6 tall. White at the bottom, moves first.

      . k .
      p p p
      . . .
      . . .
      P P P
      . K .

- The owner plays both sides. No computer opponent.
- Kings move one square any direction. No check or checkmate; kings may stand side by side.
- A game is won by capturing the king, or by getting a pawn to the far row first (row 1 for White, row 6 for Black). The pawn stays a pawn.
- Pawns move one square forward, capture diagonally forward. No double step, no en passant.
- No promotion. A promotion "upgrade" is planned later as a roguelike mechanic; ask before building it.
- Draw when no pawns are left on the board (either side), checked after every move and at the start of play.
- A side with no legal move: draw (chosen by the first agent, not the owner).

## Preparation phase
Before every game White arranges, then Black (the owner does both), each against a countdown (default 30 s, editable, saved in the browser).
- A side may place pieces only in its own two rows (Black rows 1-2, White rows 5-6). The two middle rows are off-limits. Pieces may be left undeployed (roster: 1 king, 3 pawns each).
- The king is mandatory: Ready stays disabled without one, and on timeout it is auto-placed.
- Troop cards sit under the board: name in the top 20%, icon in the bottom 80%. They grow on hover and stay highlighted when selected. A selected card shows a see-through preview on the hovered cell, red when invalid. Right-click removes a piece (on touch: tap a piece with no card selected).
- Clear all empties the side that is arranging. The layout a round started with is restored automatically for the next game (kept in localStorage).
- Only kings and pawns can be deployed so far. New roster pieces need movement rules in `rules.js` first.

## Controls (during play)
Click-to-move, drag and drop (mouse and touch), keyboard, right-click highlights and right-drag arrows, sliding animation, undo, restart. No sound (the owner removed it).

## Files
- `src/rules.js`: piece movement and the goal row
- `src/ui.js`: state, preparation phase, input, rendering
- `src/index.html`, `src/style.css`: page
- `assets/`: piece images (SVG, generated with GPT for the owner). Only kings and pawns are used so far
- `build.py`: packs everything into `mini-chess.html` (generated, never edit by hand)
- `tests/test_game.py`: browser tests

## Build and test
    python3 build.py
    pip install playwright && playwright install chromium   # first time only
    python3 tests/test_game.py

Rebuild, test and commit `mini-chess.html` along with every source change.

## Constraints
- `mini-chess.html` must work offline: no links to external scripts, fonts or images.
- Board size (6 rows, 3 columns) and the setup zones are hard-coded in `rules.js` (`goalRow`), `ui.js` (`ZONE`, `CLASSIC`, arrow layer), `style.css` and `index.html` (arrow `viewBox`).
- The project is MIT licensed and fully independent: no third-party assets, and no credits or license text in the game. Do not add borrowed assets.
