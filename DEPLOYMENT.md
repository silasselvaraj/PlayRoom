# Deploying PLAYROOM

## 1. Supabase

Finish [SUPABASE_SETUP.md](SUPABASE_SETUP.md): database, anonymous sign-ins,
private Realtime, the `match` function, then `npm run verify:match`.

## 2. Check locally

```powershell
npm test
```

```powershell
npm run build
```

## 3. Cloudflare Pages

Pages builds from the GitHub repository on every push to the production branch,
so pushing publishes.

| Setting | Value |
|---|---|
| Framework preset | Vite (or none) |
| Build command | `npm run build` |
| Output directory | `dist` |
| `VITE_SUPABASE_URL` | your project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | the `sb_publishable_…` key |

Node's version comes from `.nvmrc`. Set the variables for Production (and
Preview if used) before the first build: they are compiled into the site.
Never add a secret or `service_role` key here.

Do not add a `404.html`: without one, Pages serves the app for every route, so
invite links work. `public/_headers` sets security and caching headers.

## 4. After the first deploy

On two devices: create a guest on each, open a room, join by invite link, play a
match to the end, rematch, then reload one device mid-match.

## Updating later

- New SQL goes in a new file under `supabase/migrations/`; run it once.
- After changing anything in `supabase/functions/`, deploy the function again.
- Deploy the database and function before pushing frontend changes that need them.
