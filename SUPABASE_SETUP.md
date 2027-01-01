# Supabase setup

Project: `https://iiczmzgzudfeaoonxeyq.supabase.co`. Do these once, in order.

## 1. Create the database

1. Open the project in the Supabase dashboard, then **SQL Editor → New query**.
2. Copy the **entire** contents of [`supabase/setup.sql`](supabase/setup.sql) and paste it in.
   It contains every migration, so a new project needs no other SQL.
3. Press **Run**. You should see "Success. No rows returned". If Supabase warns
   about destructive operations, that is the script removing default permissions.
4. In a new query, run [`supabase/check.sql`](supabase/check.sql). All 8 rows
   must show `ok = true`.

The setup script is one transaction: if any statement fails, nothing is applied.
Send the error text if that happens. Do not run it twice. Later changes arrive as
new files in `supabase/migrations/`, run individually.

## 2. Allow guest players

**Authentication → Sign In / Providers → Allow anonymous sign-ins** → on, then save.

Supabase limits anonymous sign-ins per IP address per hour (**Authentication →
Rate Limits**). Keep the default. Leave CAPTCHA protection **off** for now: the
app does not support it yet (to be reviewed in phase 16).

## 3. Keep Realtime channels private

**Realtime → Settings → Allow public access** → off, if the option is shown.

## 4. Add the URL and publishable key

| Variable | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://iiczmzgzudfeaoonxeyq.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | **Project Settings → API Keys**, the `sb_publishable_…` key |

In PowerShell, from the project folder (this will not overwrite an existing file):

```powershell
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
```

```powershell
notepad .env.local
```

Paste the key directly after `VITE_SUPABASE_PUBLISHABLE_KEY=`, with no quotes or
spaces, and save. `.env.local` is ignored by Git. Never put a secret key,
`service_role` key or database password in it: every `VITE_` value is visible to
visitors. Restart `npm run dev` after changing it.

## 5. Verify the connection and guest sign-in

```powershell
npm run verify:supabase
```

All 11 steps should read `PASS`; it stops at the first failure and says what to
fix. It creates one guest named `verify_*` (safe to delete under
Authentication → Users). It creates no rooms.

Then check the app itself:

1. `npm run dev`, open http://localhost:5173, enter a username, pick an avatar.
2. You should reach "You're in". Reload the page: the same name should return.
3. In a private window, try the same username: it should be refused as taken.

`npm run verify:rooms` checks rooms and realtime. Leave it until phase 6.

## 6. Turn on matches and all the games

Do these after the steps above, from the project folder.

1. **SQL Editor → New query**. Run each file once, in order, skipping any you
   have already run (do not run `setup.sql` again):
   - [`supabase/migrations/20261230000002_matches.sql`](supabase/migrations/20261230000002_matches.sql)
   - [`supabase/migrations/20261230000003_all_games.sql`](supabase/migrations/20261230000003_all_games.sql)
2. Sign the Supabase tool in (opens your browser):

```powershell
npx supabase login
```

3. Deploy the match function:

```powershell
npx supabase functions deploy match --project-ref iiczmzgzudfeaoonxeyq --use-api
```

4. Check it with real matches:

```powershell
npm run verify:match
```

The function needs no secrets of yours: Supabase gives it the server key itself.
Redeploy it whenever a game engine changes.

A brand-new project can instead run `supabase/setup.sql` once, which contains
all three migrations, then do steps 2 to 4.

## 7. Add the eight newer games

For a project set up before 2026-12-31. In the SQL Editor, run only
[`supabase/migrations/20261231000004_new_games.sql`](supabase/migrations/20261231000004_new_games.sql),
then deploy the function again and push the frontend:

```powershell
npx supabase functions deploy match --project-ref iiczmzgzudfeaoonxeyq
```

## 8. Add the eight bluffing, strategy and card games

Run [`supabase/migrations/20270101000005_party_games.sql`](supabase/migrations/20270101000005_party_games.sql)
in the SQL Editor, deploy the function, then push the frontend.

## 9. Add Football, Carrom and Pool

Run [`supabase/migrations/20270102000006_flick_games.sql`](supabase/migrations/20270102000006_flick_games.sql)
in the SQL Editor, deploy the function, then push the frontend.
