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
- The game is won only by capturing the king.
- Pawns move one square forward, capture diagonally forward. No double step, no en passant.
- No promotion yet. A pawn on the last row stays there.
- A side with no legal move: draw (chosen by the first agent, not the owner).

## Controls
Click-to-move, drag and drop (mouse and touch), keyboard, right-click highlights and right-drag arrows, sliding animation, undo, restart. No sound (the owner removed it).

## Files
- `src/rules.js`: piece movement
- `src/ui.js`: state, input, rendering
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
- Board size (6 rows, 3 columns) is hard-coded in `rules.js`, `ui.js` (`reset`, arrow layer), `style.css` and `index.html` (arrow `viewBox`).
- The project is MIT licensed and fully independent: no third-party assets, and no credits or license text in the game. Do not add borrowed assets.
