-- Match lifecycle (phase 8). Run this once, after the initial schema.
-- server_* functions are for the match Edge Function only.

alter table public.game_sessions
  add column winner_id uuid references public.profiles (id) on delete set null,
  add column end_reason text check (end_reason in ('rules', 'resignation', 'abandonment'));

-- Closes a session, records the result and frees the room for a rematch.
-- The caller must hold the session row lock.
create function private.finish_match(p_session_id uuid, p_winner uuid, p_reason text) returns void
language plpgsql security definer set search_path = '' as $$
declare s public.game_sessions;
begin
  update public.game_sessions
     set status = 'completed', ended_at = now(), turn_player_id = null,
         winner_id = p_winner, end_reason = p_reason
   where id = p_session_id and status = 'active'
   returning * into s;
  if s.id is null then
    raise exception 'MATCH_OVER';
  end if;

  insert into public.match_results
    (session_id, game_id, player_one_id, player_two_id, winner_id, outcome, end_reason, move_count, duration_seconds)
  values
    (s.id, s.game_id, s.player_one_id, s.player_two_id, p_winner,
     case when p_winner is null then 'draw' else 'win' end, p_reason,
     (select count(*) from public.game_moves where session_id = s.id),
     extract(epoch from now() - s.created_at)::integer);

  update public.rooms set status = 'finished', expires_at = now() + interval '2 hours'
   where id = s.room_id and status = 'playing';
  update public.room_players set is_ready = false, wants_rematch = false
   where room_id = s.room_id;
end $$;

-- Checks that a match may start and says who plays. The first player listed
-- moves first: the host, then alternating on each rematch.
create function public.server_room_for_start(p_room_id uuid, p_user_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  room public.rooms;
  host_player uuid;
  other_player uuid;
  everyone_agreed boolean;
  previous public.game_sessions;
begin
  select * into room from public.rooms where id = p_room_id for update;
  if room.id is null or not exists (
    select 1 from public.room_players where room_id = p_room_id and player_id = p_user_id) then
    raise exception 'NOT_IN_ROOM';
  end if;
  if room.status not in ('waiting', 'finished') or room.expires_at < now() then
    raise exception 'ROOM_NOT_WAITING';
  end if;
  if room.status = 'waiting' and room.host_id <> p_user_id then
    raise exception 'NOT_HOST';
  end if;
  if not exists (select 1 from public.game_catalog where id = room.game_id and is_playable) then
    raise exception 'GAME_NOT_AVAILABLE';
  end if;

  host_player := room.host_id;
  select player_id into other_player from public.room_players
   where room_id = p_room_id and player_id <> host_player;
  if other_player is null then
    raise exception 'NEED_TWO_PLAYERS';
  end if;

  select bool_and(case when room.status = 'waiting' then is_ready else wants_rematch end)
    into everyone_agreed from public.room_players where room_id = p_room_id;
  if not everyone_agreed then
    raise exception 'PLAYERS_NOT_READY';
  end if;

  select * into previous from public.game_sessions
   where room_id = p_room_id order by created_at desc limit 1;
  if room.status = 'finished' and previous.player_one_id in (host_player, other_player)
     and previous.player_two_id in (host_player, other_player) then
    return jsonb_build_object('gameId', room.game_id,
      'players', jsonb_build_array(previous.player_two_id, previous.player_one_id));
  end if;
  return jsonb_build_object('gameId', room.game_id, 'players', jsonb_build_array(host_player, other_player));
end $$;

create function public.server_start_match(
  p_room_id uuid, p_user_id uuid, p_players uuid[], p_state jsonb, p_turn uuid, p_views jsonb)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  setup jsonb;
  new_id uuid;
  p uuid;
begin
  -- Checked again inside the same transaction that creates the match.
  setup := public.server_room_for_start(p_room_id, p_user_id);
  if setup -> 'players' <> to_jsonb(p_players) then
    raise exception 'STALE_VERSION';
  end if;

  insert into public.game_sessions
    (room_id, game_id, player_one_id, player_two_id, turn_player_id, created_at)
  values (p_room_id, setup ->> 'gameId', p_players[1], p_players[2], p_turn, clock_timestamp())
  returning id into new_id;

  insert into private.game_states (session_id, state) values (new_id, p_state);
  foreach p in array p_players loop
    insert into public.game_views (session_id, player_id, view, version)
    values (new_id, p, p_views -> p::text, 0);
  end loop;

  update public.rooms set status = 'playing', expires_at = now() + interval '2 hours' where id = p_room_id;
  update public.room_players set is_ready = false, wants_rematch = false, last_seen_at = now()
   where room_id = p_room_id;
  return new_id;
end $$;

create function public.server_load_match(p_session_id uuid, p_user_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  select jsonb_build_object(
           'gameId', s.game_id, 'status', s.status, 'version', s.version,
           'players', jsonb_build_array(s.player_one_id, s.player_two_id),
           'state', g.state)
    into result
    from public.game_sessions s
    join private.game_states g on g.session_id = s.id
   where s.id = p_session_id and p_user_id in (s.player_one_id, s.player_two_id);
  if result is null then
    raise exception 'NOT_IN_MATCH';
  end if;
  return result;
end $$;

-- Applies one already-validated move, only if nothing changed since it was read.
create function public.server_commit_move(
  p_session_id uuid, p_user_id uuid, p_expected_version integer, p_action jsonb, p_is_public boolean,
  p_state jsonb, p_turn uuid, p_views jsonb, p_finished boolean, p_winner uuid)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  s public.game_sessions;
  next_version integer;
begin
  select * into s from public.game_sessions where id = p_session_id for update;
  if s.id is null or p_user_id is null or (s.player_one_id is distinct from p_user_id
      and s.player_two_id is distinct from p_user_id) then
    raise exception 'NOT_IN_MATCH';
  end if;
  if s.status <> 'active' then
    raise exception 'MATCH_OVER';
  end if;
  if s.version <> p_expected_version then
    raise exception 'STALE_VERSION';
  end if;
  next_version := s.version + 1;

  insert into public.game_moves (session_id, player_id, move_number, action, is_public)
  values (s.id, p_user_id, next_version, p_action, p_is_public);
  update private.game_states set state = p_state where session_id = s.id;
  update public.game_views set view = p_views -> player_id::text, version = next_version
   where session_id = s.id;
  update public.game_sessions set version = next_version, turn_player_id = p_turn where id = s.id;
  update public.rooms set expires_at = now() + interval '2 hours' where id = s.room_id;

  if p_finished then
    perform private.finish_match(s.id, p_winner, 'rules');
  end if;
  return next_version;
end $$;

create function public.resign_match(p_session_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_player();
  s public.game_sessions;
begin
  select * into s from public.game_sessions where id = p_session_id for update;
  if s.id is null or (s.player_one_id is distinct from uid and s.player_two_id is distinct from uid) then
    raise exception 'NOT_IN_MATCH';
  end if;
  perform private.finish_match(s.id,
    case when s.player_one_id = uid then s.player_two_id else s.player_one_id end, 'resignation');
end $$;

-- A silent opponent (120 s without a heartbeat) may be claimed against.
create function public.claim_abandonment(p_session_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_player();
  s public.game_sessions;
begin
  select * into s from public.game_sessions where id = p_session_id for update;
  if s.id is null or (s.player_one_id is distinct from uid and s.player_two_id is distinct from uid) then
    raise exception 'NOT_IN_MATCH';
  end if;
  if exists (select 1 from public.room_players
              where room_id = s.room_id and player_id <> uid
                and last_seen_at > now() - interval '120 seconds') then
    raise exception 'OPPONENT_STILL_CONNECTED';
  end if;
  perform private.finish_match(s.id, uid, 'abandonment');
end $$;

-- True once both players have asked for a rematch.
create function public.request_rematch(p_room_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_player();
  room public.rooms;
begin
  select * into room from public.rooms where id = p_room_id for update;
  if room.id is null or not private.is_room_member(p_room_id) then
    raise exception 'NOT_IN_ROOM';
  end if;
  if room.status <> 'finished' then
    raise exception 'ROOM_NOT_WAITING';
  end if;
  update public.room_players set wants_rematch = true, last_seen_at = now()
   where room_id = p_room_id and player_id = uid;
  return (select count(*) = 2 and bool_and(wants_rematch)
            from public.room_players where room_id = p_room_id);
end $$;

-- Background tabs may only beat once a minute, so allow 90 s before host recovery.
create or replace function public.claim_host(p_room_id uuid)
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
                and last_seen_at > now() - interval '90 seconds') then
    raise exception 'HOST_STILL_CONNECTED';
  end if;
  perform private.remove_from_room(p_room_id, target.host_id);
end $$;

revoke execute on function private.finish_match(uuid, uuid, text) from public, anon, authenticated;

do $$
declare f text;
begin
  foreach f in array array[
    'public.server_room_for_start(uuid, uuid)',
    'public.server_start_match(uuid, uuid, uuid[], jsonb, uuid, jsonb)',
    'public.server_load_match(uuid, uuid)',
    'public.server_commit_move(uuid, uuid, integer, jsonb, boolean, jsonb, uuid, jsonb, boolean, uuid)']
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
  foreach f in array array[
    'public.resign_match(uuid)', 'public.claim_abandonment(uuid)', 'public.request_rematch(uuid)']
  loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- The first game with a rules engine.
update public.game_catalog set is_playable = true where id = 'tic-tac-toe';
