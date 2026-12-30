-- PLAYROOM initial schema: tables, access rules, profile and room functions.
-- Clients get SELECT only (narrowed by RLS). All writes go through functions.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text not null,
  avatar_id   text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint profiles_username_format check (
    char_length(username) between 3 and 20
    and username ~ '^[A-Za-z0-9]+([ _-][A-Za-z0-9]+)*$'
  ),
  constraint profiles_avatar_format check (avatar_id ~ '^[a-z]{2,20}$')
);
create unique index profiles_username_unique on public.profiles (lower(username));

-- The slug is the natural key: it is shared with the rules engines and URLs.
create table public.game_catalog (
  id           text primary key check (id ~ '^[a-z]+(-[a-z]+)*$'),
  name         text not null,
  category     text not null check (category in ('classic', 'original')),
  sort_order   smallint not null unique,
  -- Switched on by the migration that ships each game's rules engine.
  is_playable  boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.rooms (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  game_id     text not null references public.game_catalog (id),
  host_id     uuid not null references public.profiles (id) on delete cascade,
  status      text not null default 'waiting'
                check (status in ('waiting', 'playing', 'finished', 'closed')),
  options     jsonb not null default '{}'::jsonb check (jsonb_typeof(options) = 'object'),
  expires_at  timestamptz not null default now() + interval '2 hours',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index rooms_host_idx on public.rooms (host_id);
create index rooms_expiry_idx on public.rooms (expires_at) where status <> 'closed';

-- unique (room_id, seat) with seat in (1, 2) is the two-player limit.
create table public.room_players (
  room_id        uuid not null references public.rooms (id) on delete cascade,
  player_id      uuid not null references public.profiles (id) on delete cascade,
  seat           smallint not null check (seat in (1, 2)),
  is_ready       boolean not null default false,
  wants_rematch  boolean not null default false,
  last_seen_at   timestamptz not null default now(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  primary key (room_id, player_id),
  unique (room_id, seat)
);
create index room_players_player_idx on public.room_players (player_id);

create table public.game_sessions (
  id              uuid primary key default gen_random_uuid(),
  room_id         uuid references public.rooms (id) on delete set null,
  game_id         text not null references public.game_catalog (id),
  player_one_id   uuid references public.profiles (id) on delete set null,
  player_two_id   uuid references public.profiles (id) on delete set null,
  status          text not null default 'active'
                    check (status in ('active', 'completed', 'abandoned')),
  turn_player_id  uuid references public.profiles (id) on delete set null,
  version         integer not null default 0 check (version >= 0),
  ended_at        timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint game_sessions_distinct_players check (player_one_id <> player_two_id)
);
create unique index game_sessions_one_active_per_room
  on public.game_sessions (room_id) where status = 'active';
create index game_sessions_player_one_idx on public.game_sessions (player_one_id);
create index game_sessions_player_two_idx on public.game_sessions (player_two_id);

-- Complete state, including anything hidden. Never exposed through the API.
create table private.game_states (
  session_id  uuid primary key references public.game_sessions (id) on delete cascade,
  state       jsonb not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- What one player is allowed to see of that state.
create table public.game_views (
  session_id  uuid not null references public.game_sessions (id) on delete cascade,
  player_id   uuid not null references public.profiles (id) on delete cascade,
  view        jsonb not null,
  version     integer not null check (version >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (session_id, player_id)
);
create index game_views_player_idx on public.game_views (player_id);

create table public.game_moves (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references public.game_sessions (id) on delete cascade,
  player_id    uuid references public.profiles (id) on delete set null,
  move_number  integer not null check (move_number > 0),
  action       jsonb not null,
  -- false keeps a move (a ship layout, a secret code) visible to its author only.
  is_public    boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (session_id, move_number)
);

create table public.match_results (
  id                uuid primary key default gen_random_uuid(),
  session_id        uuid unique references public.game_sessions (id) on delete set null,
  game_id           text not null references public.game_catalog (id),
  player_one_id     uuid references public.profiles (id) on delete set null,
  player_two_id     uuid references public.profiles (id) on delete set null,
  winner_id         uuid references public.profiles (id) on delete set null,
  outcome           text not null check (outcome in ('win', 'draw')),
  end_reason        text not null check (end_reason in ('rules', 'resignation', 'abandonment')),
  move_count        integer not null default 0 check (move_count >= 0),
  duration_seconds  integer not null default 0 check (duration_seconds >= 0),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint match_results_draw_has_no_winner check (outcome = 'win' or winner_id is null),
  constraint match_results_winner_played check (
    winner_id is null or winner_id = player_one_id or winner_id = player_two_id
  )
);
create index match_results_player_one_idx on public.match_results (player_one_id, created_at desc);
create index match_results_player_two_idx on public.match_results (player_two_id, created_at desc);

create table public.player_statistics (
  player_id   uuid not null references public.profiles (id) on delete cascade,
  game_id     text not null references public.game_catalog (id),
  played      integer not null default 0,
  wins        integer not null default 0,
  losses      integer not null default 0,
  draws       integer not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (player_id, game_id),
  constraint player_statistics_totals check (
    wins >= 0 and losses >= 0 and draws >= 0 and played = wins + losses + draws
  )
);
create index player_statistics_game_idx on public.player_statistics (game_id, wins desc);

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create function private.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array[
    'public.profiles', 'public.game_catalog', 'public.rooms', 'public.room_players',
    'public.game_sessions', 'private.game_states', 'public.game_views',
    'public.game_moves', 'public.match_results', 'public.player_statistics']
  loop
    execute format(
      'create trigger touch_updated_at before update on %s
       for each row execute function private.touch_updated_at()', t);
  end loop;
end $$;

-- Statistics are derived from recorded results only.
create function private.record_statistics() returns trigger
language plpgsql security definer set search_path = '' as $$
declare p uuid;
begin
  foreach p in array array[new.player_one_id, new.player_two_id]
  loop
    continue when p is null;
    insert into public.player_statistics as s (player_id, game_id, played, wins, losses, draws)
    values (
      p, new.game_id, 1,
      (new.outcome = 'win' and new.winner_id is not distinct from p)::int,
      (new.outcome = 'win' and new.winner_id is distinct from p)::int,
      (new.outcome = 'draw')::int
    )
    on conflict (player_id, game_id) do update set
      played = s.played + 1,
      wins   = s.wins + excluded.wins,
      losses = s.losses + excluded.losses,
      draws  = s.draws + excluded.draws;
  end loop;
  return new;
end $$;

create trigger record_statistics after insert on public.match_results
  for each row execute function private.record_statistics();

-- ---------------------------------------------------------------------------
-- Helpers used by access policies
-- ---------------------------------------------------------------------------

create function private.is_room_member(p_room_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.room_players
    where room_id = p_room_id and player_id = (select auth.uid())
  );
$$;

create function private.is_session_player(p_session_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.game_sessions
    where id = p_session_id
      and (select auth.uid()) in (player_one_id, player_two_id)
  );
$$;

-- Presence channels are named "room:<uuid>".
create function private.can_use_room_topic(p_topic text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case
    when p_topic ~ '^room:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then private.is_room_member(substr(p_topic, 6)::uuid)
    else false
  end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges and row level security
-- ---------------------------------------------------------------------------

do $$
declare t text;
begin
  foreach t in array array[
    'profiles', 'game_catalog', 'rooms', 'room_players', 'game_sessions',
    'game_views', 'game_moves', 'match_results', 'player_statistics']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

alter table private.game_states enable row level security;
revoke all on private.game_states from public, anon, authenticated;

create policy "signed-in players read profiles" on public.profiles
  for select to authenticated using (true);
create policy "signed-in players read the catalogue" on public.game_catalog
  for select to authenticated using (true);
create policy "members read their room" on public.rooms
  for select to authenticated using (private.is_room_member(id));
create policy "members read the player list" on public.room_players
  for select to authenticated using (private.is_room_member(room_id));
create policy "participants read their session" on public.game_sessions
  for select to authenticated
  using ((select auth.uid()) in (player_one_id, player_two_id));
create policy "players read only their own view" on public.game_views
  for select to authenticated using (player_id = (select auth.uid()));
create policy "participants read public or own moves" on public.game_moves
  for select to authenticated
  using (private.is_session_player(session_id)
         and (is_public or player_id = (select auth.uid())));
create policy "participants read their results" on public.match_results
  for select to authenticated
  using ((select auth.uid()) in (player_one_id, player_two_id));
create policy "signed-in players read statistics" on public.player_statistics
  for select to authenticated using (true);

-- ---------------------------------------------------------------------------
-- Room internals
-- ---------------------------------------------------------------------------

create function private.require_player() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'NOT_SIGNED_IN';
  end if;
  if not exists (select 1 from public.profiles where id = uid) then
    raise exception 'PROFILE_REQUIRED';
  end if;
  return uid;
end $$;

-- Removes a player from a room that has no match in progress.
create function private.remove_from_room(p_room_id uuid, p_player_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare remaining uuid;
begin
  delete from public.room_players where room_id = p_room_id and player_id = p_player_id;
  if not found then
    return;
  end if;

  select player_id into remaining from public.room_players where room_id = p_room_id;

  if remaining is null then
    update public.rooms set status = 'closed' where id = p_room_id;
  else
    update public.rooms
       set status = case when status = 'closed' then 'closed' else 'waiting' end,
           host_id = remaining
     where id = p_room_id;
    update public.room_players set is_ready = false, wants_rematch = false
     where room_id = p_room_id;
  end if;
end $$;

create function private.close_expired_rooms() returns void
language plpgsql security definer set search_path = '' as $$
begin
  with expired as (
    update public.rooms set status = 'closed'
     where status <> 'closed' and expires_at < now()
     returning id
  )
  update public.game_sessions s set status = 'abandoned', ended_at = now()
    from expired e
   where s.room_id = e.id and s.status = 'active';
end $$;

-- ---------------------------------------------------------------------------
-- Functions callable by signed-in players
-- ---------------------------------------------------------------------------

create function public.upsert_profile(p_username text, p_avatar_id text)
returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  result public.profiles;
begin
  if uid is null then
    raise exception 'NOT_SIGNED_IN';
  end if;

  insert into public.profiles (id, username, avatar_id)
  values (uid, btrim(p_username), p_avatar_id)
  on conflict (id) do update
    set username = excluded.username, avatar_id = excluded.avatar_id
  returning * into result;

  return result;
end $$;

create function public.create_room(p_game_id text)
returns public.rooms
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_player();
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  bytes bytea;
  new_code text;
  result public.rooms;
  old_room uuid;
begin
  if not exists (select 1 from public.game_catalog where id = p_game_id) then
    raise exception 'UNKNOWN_GAME';
  end if;

  perform private.close_expired_rooms();

  -- One open lobby per player.
  for old_room in
    select r.id from public.rooms r
      join public.room_players rp on rp.room_id = r.id
     where rp.player_id = uid and r.status in ('waiting', 'finished')
     order by r.id
       for update of r
  loop
    perform private.remove_from_room(old_room, uid);
  end loop;

  for attempt in 1..10 loop
    bytes := uuid_send(gen_random_uuid());
    new_code := '';
    for i in 0..5 loop
      new_code := new_code || substr(alphabet, (get_byte(bytes, i) % 32) + 1, 1);
    end loop;

    insert into public.rooms (code, game_id, host_id)
    values (new_code, p_game_id, uid)
    on conflict (code) do nothing
    returning * into result;

    exit when result.id is not null;
  end loop;

  if result.id is null then
    raise exception 'ROOM_CODE_UNAVAILABLE';
  end if;

  insert into public.room_players (room_id, player_id, seat) values (result.id, uid, 1);
  return result;
end $$;

create function public.join_room(p_code text)
returns public.rooms
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_player();
  target public.rooms;
  free_seat smallint;
begin
  -- The row lock serialises simultaneous joins.
  select * into target from public.rooms
   where code = upper(btrim(p_code)) for update;

  if target.id is null then
    raise exception 'ROOM_NOT_FOUND';
  end if;
  if target.status = 'closed' then
    raise exception 'ROOM_CLOSED';
  end if;
  if target.expires_at < now() then
    raise exception 'ROOM_EXPIRED';
  end if;

  -- Already a member: this is a reconnection.
  if exists (select 1 from public.room_players
              where room_id = target.id and player_id = uid) then
    update public.room_players set last_seen_at = now()
     where room_id = target.id and player_id = uid;
    return target;
  end if;

  if target.status = 'playing' then
    raise exception 'ROOM_STARTED';
  end if;

  select s::smallint into free_seat from generate_series(1, 2) s
   where not exists (select 1 from public.room_players
                      where room_id = target.id and seat = s)
   order by s limit 1;

  if free_seat is null then
    raise exception 'ROOM_FULL';
  end if;

  insert into public.room_players (room_id, player_id, seat)
  values (target.id, uid, free_seat);

  update public.rooms set status = 'waiting', expires_at = now() + interval '2 hours'
   where id = target.id returning * into target;
  return target;
end $$;

create function public.leave_room(p_room_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_player();
  target public.rooms;
begin
  select * into target from public.rooms where id = p_room_id for update;
  if target.id is null or not private.is_room_member(p_room_id) then
    raise exception 'NOT_IN_ROOM';
  end if;
  -- Leaving a live match is a resignation, which the match service records.
  if target.status = 'playing' then
    raise exception 'MATCH_IN_PROGRESS';
  end if;
  perform private.remove_from_room(p_room_id, uid);
end $$;

create function public.set_ready(p_room_id uuid, p_ready boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_player();
  target public.rooms;
begin
  select * into target from public.rooms where id = p_room_id for update;
  if target.id is null or not private.is_room_member(p_room_id) then
    raise exception 'NOT_IN_ROOM';
  end if;
  if target.status <> 'waiting' or target.expires_at < now() then
    raise exception 'ROOM_NOT_WAITING';
  end if;
  update public.room_players set is_ready = p_ready, last_seen_at = now()
   where room_id = p_room_id and player_id = uid;
end $$;

create function public.heartbeat(p_room_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := private.require_player();
begin
  update public.room_players set last_seen_at = now()
   where room_id = p_room_id and player_id = uid;
  if not found then
    raise exception 'NOT_IN_ROOM';
  end if;
  -- Extend at most once a minute to avoid a room update on every beat.
  update public.rooms set expires_at = now() + interval '2 hours'
   where id = p_room_id and status <> 'closed'
     and expires_at > now() and expires_at < now() + interval '119 minutes';
end $$;

-- Host recovery: an absent host (60 s) loses the lobby to the player still there.
create function public.claim_host(p_room_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_player();
  target public.rooms;
begin
  select * into target from public.rooms where id = p_room_id for update;
  if target.id is null or not private.is_room_member(p_room_id) then
    raise exception 'NOT_IN_ROOM';
  end if;
  if target.status not in ('waiting', 'finished') then
    raise exception 'ROOM_NOT_WAITING';
  end if;
  if target.host_id = uid then
    return;
  end if;
  if exists (select 1 from public.room_players
              where room_id = p_room_id and player_id = target.host_id
                and last_seen_at > now() - interval '60 seconds') then
    raise exception 'HOST_STILL_CONNECTED';
  end if;
  perform private.remove_from_room(p_room_id, target.host_id);
end $$;

-- Functions are executable by everyone unless revoked.
revoke execute on all functions in schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function
  private.is_room_member(uuid),
  private.is_session_player(uuid),
  private.can_use_room_topic(text)
  to authenticated;

do $$
declare f text;
begin
  foreach f in array array[
    'public.upsert_profile(text, text)', 'public.create_room(text)',
    'public.join_room(text)', 'public.leave_room(uuid)',
    'public.set_ready(uuid, boolean)', 'public.heartbeat(uuid)',
    'public.claim_host(uuid)']
  loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Realtime
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table
  public.rooms, public.room_players, public.game_sessions, public.game_views;

create policy "room members receive presence" on realtime.messages
  for select to authenticated
  using (private.can_use_room_topic((select realtime.topic())));
create policy "room members send presence" on realtime.messages
  for insert to authenticated
  with check (private.can_use_room_topic((select realtime.topic())));

-- ---------------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------------

insert into public.game_catalog (id, name, category, sort_order) values
  ('chess', 'Chess', 'classic', 1),
  ('connect-four', 'Connect Four', 'classic', 2),
  ('checkers', 'Checkers', 'classic', 3),
  ('battleship', 'Battleship', 'classic', 4),
  ('tic-tac-toe', 'Tic-Tac-Toe', 'classic', 5),
  ('reversi', 'Reversi', 'classic', 6),
  ('gomoku', 'Gomoku', 'classic', 7),
  ('mancala', 'Mancala', 'classic', 8),
  ('dots-and-boxes', 'Dots and Boxes', 'classic', 9),
  ('nim', 'Nim', 'classic', 10),
  ('rock-paper-scissors', 'Rock Paper Scissors', 'classic', 11),
  ('backgammon', 'Backgammon', 'classic', 12),
  ('word-duel', 'Word Duel', 'classic', 13),
  ('mastermind', 'Mastermind', 'classic', 14),
  ('slapjack', 'Slapjack', 'classic', 15),
  ('territory', 'Territory', 'original', 16),
  ('treasure-run', 'Treasure Run', 'original', 17),
  ('shift', 'Shift', 'original', 18),
  ('hex-clash', 'Hex Clash', 'original', 19),
  ('potion-panic', 'Potion Panic', 'original', 20),
  ('lightshift', 'Lightshift', 'original', 21),
  ('island-wars', 'Island Wars', 'original', 22),
  ('memory-heist', 'Memory Heist', 'original', 23);
