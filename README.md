# Roguelike Chess

A 3x6 mini chess game: three pawns and a king per side, and you play both.

**Play:** download `mini-chess.html` and open it in a browser. It works offline. (`index.html` just redirects to it, so the repo can also be served as a GitHub Pages site.)

- Win by capturing the enemy king, or by getting a pawn to the far end first. There is no check or checkmate.
- It is a draw when only the two kings are left.
- Kings move one square any direction. Pawns move one forward and capture diagonally. No promotion.
- Before each game, White then Black arrange their pieces on their own two rows against a countdown (30 seconds by default, adjustable). Pick a troop card, click a cell to place, right-click to remove.
- Click or drag to move. Right-click highlights a square, right-drag draws an arrow.

Development notes are in [AGENTS.md](AGENTS.md).

Licensed under [MIT](LICENSE).
