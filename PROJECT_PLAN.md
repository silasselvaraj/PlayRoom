# PLAYROOM project plan

> Two Players. One Room. Endless Ways to Play.

Phases are completed in order. A phase is **done** only when every completion
criterion is met and verified. **Code complete** means written and tested
locally but still waiting on something only the project owner can do.

Status key: `[ ]` not started · `[~]` in progress or code complete · `[x]` done

---

## Phase 1: Repository inspection and planning
**Depends on:** nothing
- [x] Inspect the repository, Git state, tooling and configuration
- [x] Write `PROJECT_PLAN.md`, `ARCHITECTURE.md`, `DEVELOPMENT_LOG.md`
- [x] Identify missing configuration

**Complete when:** the plan covers all 20 phases and the gaps are listed.

## Phase 2: Project foundation
**Depends on:** 1
- [x] Vite, React, TypeScript, scripts, folder structure
- [x] Global styles, design tokens, routing, error boundary
- [x] Environment configuration, `.env.example`, `.gitignore`

**Complete when:** type check, tests and production build pass.

## Phase 3: Design system
**Depends on:** 2
- [x] Typography, palette, spacing, responsive layout
- [x] Buttons, cards, modals, inputs, navigation, toasts, loading states

**Complete when:** components are keyboard accessible and checked at phone and desktop widths.

## Phase 4: Landing page and player identity
**Depends on:** 3
- [x] Landing page and branding
- [x] Username and avatar selection
- [x] Anonymous Supabase sign-in, session restore, profile creation

**Complete when:** a new guest can create a profile against the real project and it is restored after a reload.

## Phase 5: Database and security
**Depends on:** 4
- [x] Tables, keys, constraints, indexes, RLS, functions
- [x] `supabase/migrations/`, single paste-in setup file, `SUPABASE_SETUP.md`
- [x] Local tests of the SQL and its access rules

**Complete when:** the SQL has been applied to the real project and `npm run verify:supabase` passes.

## Phase 6: Backend services and multiplayer foundation
**Depends on:** 5 (applied)
- [x] Room service, realtime service, presence, heartbeat
- [~] Edge Function skeleton with authentication and membership checks (tested locally, not deployed)
- [x] Minimal two-player test flow

**Complete when:** two separate browser sessions exchange updates through Supabase.

## Phase 7: Room system and lobby
**Depends on:** 6
- [x] Create, join, codes, invitation links, two-player limit
- [x] Ready states, host controls, leave, expiry, reconnection
- [~] Start validation and host recovery (tested locally; needs migration 2)

**Complete when:** the whole flow works across two separate browser sessions.

## Phase 8: Game session infrastructure
**Depends on:** 7
- [~] Engine contract, registry, lazy loading
- [~] `match` Edge Function: start, move, resign, rematch, abandonment
- [~] Per-player views, versioned commits, result recording

Code complete and tested locally. Waiting for migration 2 and the function
deployment, then `npm run verify:match`.

**Complete when:** a test engine runs a full lifecycle, including rejected and stale actions.

## Phases 9 to 13: the 23 games
**Depends on:** 8
- [~] Classics: Chess, Connect Four, Checkers, Battleship, Tic-Tac-Toe
- [~] Classics: Reversi, Gomoku, Mancala, Dots and Boxes, Nim
- [~] Classics: Rock Paper Scissors, Backgammon, Word Duel, Mastermind, Slapjack
- [~] Originals: Territory, Treasure Run, Shift, Hex Clash
- [~] Originals: Potion Panic, Lightshift, Island Wars, Memory Heist

Engines, interfaces, rules (`docs/RULES.md`) and tests are written and deployed;
all 23 start on the real project. Waiting for play across two browsers.

**Complete when (every game):** engine tests pass; own visual theme; rules
screen; playable to a result across two browsers; reconnect works.

## Phase 14: Game discovery and library
**Depends on:** 13
- [x] Artwork, descriptions, categories, duration, difficulty
- [x] Search, filters, featured, recently played, detail pages

**Complete when:** all 23 games are discoverable and every link works.

## Phase 15: Profiles and statistics
**Depends on:** 14
- [~] Profile, history, win rates, per-game stats, leaderboards (needs migration 3)
- [ ] Favourites

**Complete when:** every number shown comes from server-recorded results.

## Phase 16: Security and reliability
**Depends on:** 15
- [~] Review of RLS, permissions, hidden information, races and duplicates (local tests)
- [ ] Hostile-request tests against the real project

**Complete when:** each hostile case is rejected by the server.

## Phase 17: Polish and animation
**Depends on:** 16
- [~] Transitions, piece movement, turn indicators, mobile layout (not yet reviewed in live matches)
- [ ] Optional sound

## Phase 18: Testing and bug fixing
**Depends on:** 17
- [x] Types, build, unit, rules and database tests for all 23 games
- [ ] Two-browser tests across all 23 games

## Phase 19: Deployment preparation
**Depends on:** 18
- [x] `DEPLOYMENT.md`, Cloudflare Pages settings, Supabase checklist

## Phase 20: Final acceptance
**Depends on:** 19
- [ ] Site loads · [ ] guest identity · [ ] profiles persist · [ ] create room · [ ] join room
- [ ] invite links · [ ] players see each other · [ ] ready sync · [ ] match start
- [ ] 23 games available · [ ] all rules functional · [ ] actions sync · [ ] hidden info private
- [ ] win/loss/draw · [ ] rematch · [ ] reconnection · [ ] statistics · [ ] trusted leaderboards
- [ ] desktop and mobile · [ ] production build
