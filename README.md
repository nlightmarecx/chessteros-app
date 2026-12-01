# Chessteros

A wooden, landscape-only chess web app. Blue (bottom) plays green (top).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build into dist/
```

## Scripts

| Script | What it does |
| --- | --- |
| `npm run assets` | Rebuilds `src/assets/game/*` from the raw art in `../DIYM Chessteros` (removes white backgrounds, cuts the piece sheet, makes the blue set from the green one). Override the source folder with `CHESSTEROS_ART=...`. |
| `npm run check:puzzles` | Checks every puzzle solution is legal and ends in mate, and smoke-tests the engine. |

## What works

- **Duel**: local two-player game with full rules (chess.js): castling, en passant, promotion picker, check, mate, stalemate, repetition, 50-move rule and insufficient material.
- 5:00 clocks for each side. Each clock starts after that side's first move. Running out of time loses, or draws if the opponent can't mate.
- Draw offer (the other side accepts or declines), resign, and stepping back/forward through the moves (also with the ← → keys).
- Click-to-move or drag-and-drop, with legal-move dots, last-move and check highlights.
- **AI Bot**: you play Blue against a small alpha-beta engine that runs in a Web Worker. **Hint** (lightbulb) asks the same engine for a move.
- **Puzzles**: starter set of mate puzzles with hints and a Next Puzzle button.
- **Club**: placeholder screen.
- Sound toggle (synthesised sounds, remembered between visits). Shows a "rotate your device" screen in portrait on phones and tablets.

## Layout

```
src/
  App.tsx                 left menu + current mode screen
  screens/GameScreen.tsx  Duel / AI Bot / Puzzles (clocks, mascot, board, controls, dialogs)
  screens/ClubScreen.tsx  placeholder
  game/useChessGame.ts    rules, clocks, results, history cursor
  game/sound.ts           sound effects + mute setting
  engine/                 bot / hint engine (engine.ts) and its Web Worker wrapper
  modes/                  menu definitions and the puzzle list
  components/             Board, Clock, Controls, Mascot, SideMenu, Dialog, ...
scripts/                  asset pipeline and puzzle checker
```

The whole UI sits on a fixed 16:9 stage that scales to fit the window. All sizes use `cqh` container units, so it looks the same at any resolution.

## Roadmap

- Stronger bot: swap `engine/engine.ts` for Stockfish WASM, keeping the `askEngine` call the same. Add difficulty levels.
- Puzzles: load from the Lichess puzzle DB or an API. Add rating and streaks.
- Club / online Duel: accounts plus a realtime backend (e.g. Supabase or a WebSocket server), with houses, chat and challenges.
- Art: no unselected art exists yet for "AI Bot" or "Club" (currently a dimmed copy of the selected art), and no Viking mascot (the scholar avatars stand in for it).
