# Design: the roguelike layer

Status: design only. None of this is built yet. The game today is a single 3x6 round with a preparation phase (see `AGENTS.md`).

Agents: build only what is marked **Decided**. Anything under **Proposed** or **Open** needs the owner's answer first.

## Decided

**Players**
- A human plays White. Black is either a human on the same device or the computer.
- Online play for a second human is wanted eventually but is parked until there is a backend. Keep game state plain and serializable, and make card rolls come from a shared seed, so online can be added without a rewrite.

**A match** (the "run")
- A match is a series of rounds. Each round is today's game: both sides arrange their pieces in the preparation phase, then play. The existing win and draw conditions decide each round.
- Each side starts with 5 HP.
- A loss costs the loser 1 HP. A draw costs each side 0.5 HP. Damage is always flat.
- A side at 0 HP loses the match.
- Every round deals exactly 1 damage in total, so a match lasts at least 5 and at most 10 rounds.
- Solo play is the same game: you against the computer, which has its own 5 HP.

**Cards**
- After every round except the one that ends the match, each side picks one of three cards. Win, loss and draw all give a pick.
- A card lasts for the rest of the match.
- A player can take each card only once (cards do not stack). Both players can be offered the same card.
- A player's offers skip cards they already own, and never show the same card twice in one offer.
- Cards have rarity levels (at least common and uncommon). Each pick rolls rarity slots, for example one uncommon and two commons. Both players get the same rarity slots, but each draws different random cards inside them.
- Since a player gets at most 9 picks per match and cards can't stack, each rarity needs a pool of distinct cards big enough to keep the offers varied.

**Board**
- The board grows at fixed intervals during a match.

**Card ideas** (examples from the owner, not a final list)
- Pawns capture the piece straight in front of them.
- Pawns can always move two squares forward.
- Pawns can step one square sideways.
- Knights move twice.
- Bishops jump over pieces.
- Cards that add pieces to a side's roster (rook, bishop, knight, queen).

## Proposed (the owner has not confirmed)

- **Both sides reach 0 HP in the same round** (for example after ten draws): the side with more round wins takes the match. If that is tied too, play one decider round, where a draw replays.

## Open

- Rarity names and odds.
- The board growth schedule: how often, by how much, and whether it adds a row or a column.
- The card list and the effect of each card.
- How the computer opponent plays, how strong it is, and how it picks cards.
- Whether the computer's strength or cards scale up during a solo match.
- Whether the card picks are hidden from the other player until both have chosen.
- Whether HP is shown as hearts with half hearts, or as a number.

## Implementation notes

These follow from the design. They are suggestions, not decisions.

- **Per-side modifiers.** Card effects belong to one side, so the game state needs a list of modifiers per side. Piece moves then depend on the side's modifiers. Undo must restore them, so they go into `snapshot()` in `rules.js`.
- **Match state.** A match holds both sides' HP, the round number, each side's owned cards and the roster they add. It needs to be serializable.
- **Cards that change the turn** (for example "knights move twice") change how a turn works, which is a bigger change than cards that only add moves.
- **Bigger boards.** The saved layout from the preparation phase will not fit a bigger board, so layout memory has to be per match. The goal row already follows `ROWS`.
- **Faster pawn races.** Two-square pawns shorten the pawn race a lot. Check the balance whenever a card changes pawn movement.
- **Computer opponent.** `legalMoves` and `playMove` in `rules.js` have no DOM, so an AI can use them directly. The computer's setup and card picks need their own logic.
- **Roster size.** Each side's setup area is 2 rows, which is 6 squares on the current board. The king and three pawns already use 4, so roster growth depends on the board growing.
