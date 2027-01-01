# Development log

## 2026-12-30: Phases 1 to 5

**Starting point:** empty repository (no commits), no Supabase configuration.

### Built
- Phase 1: plan, architecture and this log.
- Phase 2: Vite, React, TypeScript, routing, error boundary, environment handling.
- Phase 3: tokens, fonts, buttons, cards, modal, inputs, header, toasts, spinner, logo, 12 avatars.
- Phase 4: landing page, guest identity, profile creation and editing, session restore.
- Phase 5: schema, row level security, profile and room functions, presence channel
  policies, `setup.sql`, setup guide, project verification script.

### Verified
- `npm test`: 27 tests passed (components, configuration, and SQL plus access
  rules on PGlite with a stand-in for Supabase's `auth` and `realtime` schemas).
- `npm run build`: type check and production build passed.
- Landing page viewed at desktop and 375 px widths: no console errors, no horizontal overflow.

### Not verified
- Nothing has run against the real Supabase project. `setup.sql` is **not applied**.
- Guest sign-in, profile save and restore need the publishable key.
- Settings and welcome pages, modal and toasts are covered only by tests or not
  at all visually, since reaching them needs a real session.
- Cloudflare Pages deployment has not been attempted.

### Decisions
- `game_catalog` uses the game slug as its key instead of a UUID.
- Rooms can be opened for any catalogued game, so the lobby can be tested before
  engines exist. Starting a match will require `is_playable` (phase 8).
- Match and session write functions are left to phase 8, with the engine contract.
- Games, library, lobby and profile navigation are not shown until they work.

### Known issues
- The main bundle is about 145 kB gzipped; split per route when game modules arrive.
- Some antivirus software inspects HTTPS. If `npm install` fails with
  `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, check for a custom `cafile` in npm config
  and pass the antivirus root certificate with `--cafile=<path>`.

### Waiting on the project owner
1. Run `supabase/setup.sql`, enable anonymous sign-ins, add `.env.local`
   (see `SUPABASE_SETUP.md`), run `supabase/check.sql`, then `npm run verify:supabase`.

### Later the same day: setup audit
- At the owner's request, no room or multiplayer work until connection and guest sign-in are verified.
- Split the checks: `verify:supabase` (connection, setup, sign-in) and `verify:rooms`.
- Added `supabase/check.sql` for the SQL Editor, covered by a test.
- `.env.local` not present yet; nothing verified against the real project.

### Next
Finish verifying phases 4 and 5 against the real project, then phase 6.

## 2026-12-30: Phases 3 to 5 verified
- Owner applied `setup.sql` and enabled anonymous sign-ins.
- `npm run verify:supabase`: all 11 steps passed against the real project.
- In the app on localhost: guest created, restored after reload, duplicate name
  (different case) refused from a separate origin.
- Settings page, toast and end-session dialog checked in the browser; settings
  also at 375 px. No console errors.
- Not verified yet: room functions, realtime and presence on the real project
  (`verify:rooms`, phase 6); Cloudflare Pages deployment.
- Test data left in the project: guests named `verify_*`, "Test Player One",
  and one guest account with no profile.

This supersedes the "Not verified" and "Waiting on the project owner" notes above
for phases 3 to 5.

## Phase 6: backend services and multiplayer foundation

### Built
- Room service, one private Realtime channel per room (row changes and presence),
  15 s heartbeat, `useRoom` hook.
- `match` Edge Function skeleton (`ping` only) and its client.
- Development-only test page `/dev/rooms`, excluded from production builds.

### Verified
- `npm test` (41 passed), type check and production build.
- `npm run verify:rooms` on the real project: all checks passed, including a
  refused third player, an outsider refused on the private channel,
  disconnect, reconnect and leave.
- Two browser sessions (separate origins): presence, join, ready and leave
  crossed in real time.

### Not verified
- The Edge Function is not deployed; `index.ts` has never run. Its request
  handling is tested locally.
- Real devices on different networks.

### Notes
- Realtime does not filter DELETE events. A leaving player is still noticed
  because the same function updates the `rooms` row.

## Phases 7 and 8

### Built
- Lobby, invite links (`/join/:code`), rejoin list, leave, host takeover.
  The `/dev/rooms` test page is gone.
- Engine contract, match service and function, migration 2, match screen,
  Tic-Tac-Toe (engine, chalkboard UI, rules).

### Verified
- `npm test` (79 passed): includes matches played through the service against
  the real SQL functions on PGlite. Production build passes.
- Lobby in two browser sessions on the real project: invite link, presence,
  ready, leave, rejoin.

### Not verified
- Migration 2 is not applied and the function is not deployed, so no match has
  run on the real project and the match screen has not been seen in a browser.

### Known issues
- The main bundle is just over 500 kB (before gzip); split it before release.
- The Supabase CLI is now a dev dependency.

## Phases 9 to 19

### Built
- Engines, boards, rules and artwork for the remaining 22 games. Host settings
  for Dots and Boxes, Nim and Rock Paper Scissors.
- Migration 3: room options, all games playable, leaderboard function.
- Game library, detail pages, profile with history, leaderboard, `DEPLOYMENT.md`.
- chess.js (with `supabase/functions/match/deno.json` for Deno).

### Verified
- Type check, tests and production build pass. Every engine is played to a
  result with random legal moves; targeted rule and hidden-information tests.
- All boards rendered and clicked through locally in a temporary harness, at
  desktop and phone widths.

### Not verified
- No match has run on the real project: the function is not deployed, and
  migration 3 is new. The Deno bundle (including chess.js) is untested.
- Two-browser play, reconnection and rematch for the new games.

### Known limits
- Chess replays its move list on every action.
- Slapjack favours whoever's slap reaches the server first.
- The main bundle is just over 500 kB (before gzip).
- No favourites or sound.


## First live matches (2026-12-30)
- Migrations applied and `match` deployed to the real project.
- `npm run verify:match`: all 14 checks pass.
- `npm run verify:games`: all 23 games start, give both players a view and
  accept a resignation; the leaderboard answers. This supersedes "no match has
  run on the real project" above.
- Still untested: moves in the other 22 games on the live server, and play in
  two browsers.

## Two-browser play (2026-12-30)
- All 23 games played between two tabs on the real project with a temporary
  autoplayer (random moves, a few dozen per game at most, usually ended by
  resignation). Rematch checked in Tic-Tac-Toe, Nim and Battleship; rejoining
  after leaving the page checked in Gomoku.
- Fixed: controls could unlock before the new view arrived, so the next move was
  refused with "The board changed"; Backgammon rebuilt its points on every
  change, losing keyboard focus.
- Changed: when one player leaves a finished room, the other keeps the result
  screen and chooses when to return to the lobby (kept in the open page only; a
  reload shows the lobby).
- Still untested: most games played out to a natural finish through the UI,
  claiming an abandoned match, two physical devices.

## Faster moves (2026-12-31)
- Pushed match rows are applied to the board directly; the room loads in
  parallel; the match function is called in eu-west-1 (the database's region);
  a move's reply carries the mover's new view (needs the function redeployed).
- Two tabs, Gomoku, six moves, click to board: about 2.5 s before; after, about
  0.6-0.9 s for four moves and 1.7-2.2 s for two (the first and third from one
  tab, when its function call itself was slow). Function not yet redeployed.
- Not done: showing a move before the server accepts it.

## Eight more games (2026-12-31)
- Nine Men's Morris, Ultimate Tic-Tac-Toe, Dominoes, Crazy Eights, Pig, Thin
  Ice, Lighthouse, Secret Auction (31 games in all).
- Needs migration 4, then a function deploy, then the frontend.
- Live check: all eight played to a win by the rules through the deployed
  function (random moves, script), then opened and played between two browser
  tabs, ending by resignation, with no console errors.

## Eight more games (2027-01-01)
- Two Truths and a Lie, Same Page?, Liar's Dice, Wall Run, Move Cards, Bazaar,
  Five Dice, Gin Rummy (39 games, two players each).
- Needs migration 5, then a function deploy, then the frontend.
- The team games (Sketch & Guess, Bomb Squad, Mind Meld, Silent Count) have
  engine and board files but are not registered, so they are not in the site or
  the function. They would also need team-result handling before going live.

Live check (2027-01-01): all eight played to a finish by script against the real
project, and started and synced in two browser tabs.

## Football, Carrom and Pool (2027-01-02)
- Shared physics in `_shared/games/discs.ts`: the function decides each shot and
  the browser replays it with the same code (42 games).
- Simplified rules: carrom fouls return coins; pool has no spin or called shots.
- Needs migration 6, then a function deploy, then the frontend.

Live check (2027-01-02): all three played to a finish by script against the real
project, with server and local results identical, and the opponent's replay seen
in a second tab. Fixed afterwards: on short screens the table ran off the bottom,
and a shrunken table read drags in the wrong place. Needs a frontend push only.
