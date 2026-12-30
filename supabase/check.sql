-- Read-only. Run in the SQL Editor after setup.sql; every row should show ok = true.
with checks (name, expected, actual) as (
  values
    ('public tables', 9,
      (select count(*) from pg_tables where schemaname = 'public' and tablename in
        ('profiles', 'game_catalog', 'rooms', 'room_players', 'game_sessions',
         'game_views', 'game_moves', 'match_results', 'player_statistics'))),
    ('tables with row level security', 9,
      (select count(*) from pg_tables where schemaname = 'public' and rowsecurity and tablename in
        ('profiles', 'game_catalog', 'rooms', 'room_players', 'game_sessions',
         'game_views', 'game_moves', 'match_results', 'player_statistics'))),
    ('access policies', 9,
      (select count(*) from pg_policies where schemaname = 'public')),
    ('private state table', 1,
      (select count(*) from pg_tables where schemaname = 'private' and tablename = 'game_states')),
    ('player functions', 7,
      (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname in
        ('upsert_profile', 'create_room', 'join_room', 'leave_room', 'set_ready', 'heartbeat', 'claim_host'))),
    ('realtime tables', 4,
      (select count(*) from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public'
        and tablename in ('rooms', 'room_players', 'game_sessions', 'game_views'))),
    ('presence policies', 2,
      (select count(*) from pg_policies where schemaname = 'realtime' and policyname like 'room members%')),
    ('games in catalogue', 31,
      (select count(*) from public.game_catalog))
)
select name, expected, actual, expected = actual as ok from checks;
