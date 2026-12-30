# Chessteros

A wooden, landscape-only chess web app. Blue (bottom) plays green (top).

**Play it live: https://nlightmarecx.github.io/chessteros-app/**

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build into dist/
npm run deploy     # build and publish to GitHub Pages (gh-pages branch)
```

## Scripts

| Script | What it does |
| --- | --- |
| `npm run assets` | Rebuilds `src/assets/game/*` from the raw art in `../DIYM Chessteros` (removes white backgrounds, cuts the piece sheet, makes the blue set from the green one). Override the source folder with `CHESSTEROS_ART=...`. |
| `npm run check:puzzles` | Checks every puzzle solution is legal and ends in mate, and smoke-tests the engine. |

## What works

- **Puzzles** (the app opens here): random puzzles from the public [Lichess API](https://lichess.org/api#tag/Puzzles) (`/api/puzzle/next`, no account needed). The opponent's last move is played first, then you solve. Opponent replies play automatically, and any mating move is accepted. There's a hint (highlights the piece to move), Show solution (flag) and Next Puzzle. If Lichess can't be reached, it falls back to built-in puzzles.
- **Starting level** (`game/placement.ts`): new players say how well they know chess. Beginners get 9 short lessons on how the pieces move (`game/lessons.ts`) and start at Elo 400. Others take a test that gets harder or easier with every answer: at least 5 puzzles, until they miss two, 10 at most (three misses in a row end it early and offer the lessons). No hearts or XP. Settings > Start over runs it again.
- **Jump ahead** (`game/jump.ts`): tap a locked level and solve 4 of 5 puzzles from the levels in between to open it. Costs no hearts; Elo and XP count.
- **Puzzle rating** (`game/rating.ts`): your Elo goes up or down against each puzzle's Lichess rating, with the Glicko formula: big steps while the rating is new, about 17 points for an even puzzle once it has settled. It's saved in the browser. A wrong first try or using Show solution counts as a loss.
- **Duel**: local two-player game with full rules (chess.js): castling, en passant, promotion picker, check, mate, stalemate, repetition, 50-move rule and insufficient material.
- 5:00 clocks for each side. Each clock starts after that side's first move. Running out of time loses, or draws if the opponent can't mate.
- Draw offer (the other side accepts or declines), resign, and stepping back/forward through the moves (also with the ← → keys).
- Whose move it is: the clock of the side to move glows, and its name plate shows a pulsing **TO MOVE** tag.
- Click-to-move or drag-and-drop, with legal-move dots, last-move and check highlights.
- **Pre-moves** (`game/premove.ts`): while waiting for the opponent, pick the next move; it is played at once if it is legal, otherwise dropped. A click or right click cancels it. In a Duel it uses one command, and never answers a "find the best move" stop.
- **Arrows and circles** (`components/BoardDrawings.tsx`): right-click a square for a circle, right-drag for an arrow. Shift/Ctrl = red, Alt = blue, both = yellow. Draw it again to remove it, left-click to clear all. Shift + left button also draws.
- **Puzzle path**: a Duolingo-style road of 15 levels, from Level 0 (Mate in 1, easiest) up to a grandmaster mix. Each level is a Lichess theme at a set difficulty. Solve 5 cleanly to unlock the next. Progress is saved in the browser (`modes/levels.ts`).
- **Your Hero** (`hero/`): the tab next to Progress. The player's name, Elo, level, XP and coins (1 per 10 XP), and a hero they build: gender, race, skin, face, hair, beard, hair color and height, in plain stone age clothes. The hero is drawn as SVG from the saved choices and also stands in Duel.
- **Houses**: five house banners (Kyoto, Memphis, Athens, Oslo, Lyon) with points, rank and Join. Points are placeholders, and the house avatars are stand-ins.
- **Laboratory** (`lab/`, `picture-server/`): the player describes a chess piece in Georgian or English and gets 4 pictures of it, all in one style. The steps after that (3D, mold, print, cast) are still a concept with one sample tower. 5 drawings a day per browser.
- **Clubs**: a search-engine-style directory of after-school clubs in Tbilisi (chess, robotics & STEAM, sports, arts & literature) with search, sort and two promoted "Ad" slots on top. Pick opens the details and a trial-lesson request (demo). Names and addresses are researched. Trainers, prices and ratings are placeholders (`modes/clubs.ts`).
- A small alpha-beta engine (Web Worker) powers the Duel hint. A "vs bot" mode is ready but not in the menu yet (`<GameScreen mode="bot" />`).
- Sound toggle (synthesised sounds, remembered between visits). Shows a "rotate your device" screen in portrait on phones and tablets.

## Picture server

`picture-server/worker.js` is a Cloudflare Worker that draws the Laboratory's pictures with Workers AI. A text model first turns the player's words into a safe English description; the common look is the `STYLE` text in that file. Nothing is stored. On Cloudflare's free plan it stops at the daily limit (about 22 drawings of 4 pictures) and never bills.

- Publish: `cd picture-server && npx wrangler deploy`, or paste `worker.js` in the Cloudflare dashboard and add the bindings from `wrangler.toml`.
- Connect: put its address in `.env.production` as `VITE_PICTURE_SERVER=https://...`. Without it the Laboratory shows only its sample pictures.
- Test: `npm run check:pictures` (uses stand-ins, costs nothing).

## Layout

```
src/
  App.tsx                 left menu + current mode screen
  screens/PuzzleScreen.tsx      Lichess puzzles + rating
  screens/GameScreen.tsx        Duel (and the hidden vs-bot mode)
  screens/HousesScreen.tsx      house cup banners
  screens/ClubsScreen.tsx       club directory
  modes/levels.ts               puzzle path levels + progress
  modes/lichess.ts              Lichess puzzle client (+ offline fallback)
  game/rating.ts                local puzzle Elo
  game/useChessGame.ts    rules, clocks, results, history cursor
  game/sound.ts           sound effects + mute setting
  engine/                 bot / hint engine (engine.ts) and its Web Worker wrapper
  modes/                  menu definitions and the puzzle list
  components/             Board, Clock, Controls, TalkingHero, SideMenu, Dialog, ...
scripts/                  asset pipeline and puzzle checker
```

The whole UI sits on a fixed 16:9 stage that scales to fit the window. All sizes use `cqh` container units, so it looks the same at any resolution.

## Roadmap

- Stronger bot: swap `engine/engine.ts` for Stockfish WASM, keeping the `askEngine` call the same. Add difficulty levels.
- Puzzles: themes and difficulty filters, streaks, and a server-side rating once accounts exist.
- Houses / Clubs / online Duel: accounts plus a realtime backend (e.g. Supabase or a WebSocket server), with chat and challenges.
- Your Hero: a shop where coins buy new clothes.

## Languages

The whole app is in Georgian (the default) and English; the switch is at the foot of the menu and in Settings. In a component: `const t = useT()` and `t('Done', 'მზადაა')`. For data: a `Text` field (`{ en, ka }`) read with `[lang]`. Every new text needs both. The menu buttons have their word in the picture, so a new one needs a `-ka` version too.
