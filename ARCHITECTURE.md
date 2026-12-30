# Architecture

## Shape

```
Browser (React SPA, Cloudflare Pages)
   │  anonymous Supabase Auth session
   ├── RPC ──────────► Postgres functions   (profile, rooms, ready, heartbeat)
   ├── invoke ───────► Edge Function "match" (start, move, resign, rematch)
   │                        │ runs the TypeScript rules engine
   │                        ▼
   │                   service-role-only RPC (versioned atomic commit)
   └── Realtime ◄───── row changes (RLS filtered) + private presence channel
```

## Folders

```
src/
  app/          routing, providers, error boundary
  components/   design system (ui/), layout, avatars
  features/     identity, and later rooms, lobby, profile, leaderboard
  games/<id>/   one UI module per game (from phase 8)
  lib/          Supabase client, environment, errors
  styles/       tokens and global CSS
supabase/
  functions/_shared/games/<id>/   rules engines (pure TypeScript, no React)
  migrations/                     ordered SQL
  setup.sql                       generated from migrations, for the SQL Editor
tests/db/       SQL and RLS tests on an in-process Postgres (PGlite)
```

Engines live under `supabase/functions/_shared` so the Edge Function bundles
them without a copy step. The frontend may import their types and pure helpers.

## Rules of authority

1. The browser never writes to a table. Clients have `SELECT` only, narrowed by
   RLS; every change goes through a function that checks who is asking.
2. Rooms and lobby actions are `SECURITY DEFINER` Postgres functions.
3. Game actions go to the Edge Function, which checks membership, status, turn
   and legality, then commits with the version it read. A stale version fails.
4. Results and statistics are written only inside that commit.

## Hidden information

| Data | Where | Who can read |
|---|---|---|
| Full game state (ships, decks, codes) | `private.game_states` | server only; the schema is not exposed by the API |
| Each player's view of the state | `public.game_views` (one row per player) | that player only |
| Turn, status, version | `public.game_sessions` | the two participants |
| Move log | `public.game_moves` | each player sees their own moves and moves marked public |

The server computes both players' views at commit time. A browser cannot
receive what was never put in its row.

## Engine contract

The contract is `supabase/functions/_shared/games/types.ts`: create state,
parse, validate, apply, turn, result and per-seat view. Resign, abandonment and
rematch are database functions, since they need no game rules.

Randomness is injected, so tests are deterministic and dice and decks are
generated only on the server.

## Connection policy

- Presence on a private channel `room:<id>` drives the on-screen indicator only.
- A heartbeat function records `last_seen_at`; decisions use that server time.
- A disconnect never loses a match by itself. After **120 seconds** without a
  heartbeat the other player may claim the win, or keep waiting.
- In the lobby, if the host is gone for **90 seconds** (or leaves), the other
  player becomes host. In a live match, leaving counts as resigning.
- Rooms expire after **2 hours** without activity.

## Simultaneous actions

Rock Paper Scissors keeps each choice in private state until both lock in.
In Slapjack the first slap to be committed by the server wins; a later one is
judged against the new state.

## Guest identity

Supabase anonymous sign-in, persisted in browser storage. Clearing site data or
signing out loses the identity permanently, and the UI says so.

## Adding or changing a game

1. Engine in `supabase/functions/_shared/games/<id>.ts`, added to `registry.ts`.
2. Rules in `rules.ts` (then `npm run docs:rules`).
3. Board in `src/games/<id>/`, added to `src/games/registry.ts`, `meta.ts` and `GameArt.tsx`.
4. A migration to list it in `game_catalog`, and redeploy the `match` function.

Views carry the legal moves where the interface needs them, so boards import
only types, constants and small pure helpers from engines.
