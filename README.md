# PLAYROOM

**Two Players. One Room. Endless Ways to Play.**

A two-player online game lounge: React, TypeScript and Vite on Cloudflare Pages,
with Supabase for identity, data and realtime.

23 games for two players. In development: see [PROJECT_PLAN.md](PROJECT_PLAN.md)
for progress, [docs/RULES.md](docs/RULES.md) for every game's rules and
[DEPLOYMENT.md](DEPLOYMENT.md) to publish it.

## Run locally

Needs Node 22.12 or later.

```
npm install
npm run dev
```

The app needs a Supabase publishable key: see [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | development server on port 5173 |
| `npm test` | unit, component and database tests |
| `npm run build` | type check and production build into `dist/` |
| `npm run db:bundle` | rebuild `supabase/setup.sql` from migrations |
| `npm run docs:rules` | rebuild `docs/RULES.md` from the in-app rules |
| `npm run verify:supabase` | check connection, database setup and guest sign-in |
| `npm run verify:rooms` | check rooms and realtime |
| `npm run verify:match` | play real matches on the project |
