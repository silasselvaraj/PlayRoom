-- Phases 9-15: room options, every game playable, leaderboards.
-- Run once, after the matches migration.

create function public.set_room_options(p_room_id uuid, p_options jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := private.require_player();
  target public.rooms;
begin
  select * into target from public.rooms where id = p_room_id for update;
  if target.id is null or not private.is_room_member(p_room_id) then
    raise exception 'NOT_IN_ROOM';
  end if;
  if target.host_id <> uid then
    raise exception 'NOT_HOST';
  end if;
  if target.status <> 'waiting' then
    raise exception 'ROOM_NOT_WAITING';
  end if;
  if jsonb_typeof(p_options) is distinct from 'object' or length(p_options::text) > 500 then
    raise exception 'ILLEGAL_MOVE';
  end if;
  update public.rooms set options = p_options where id = p_room_id;
  -- Changed settings need fresh agreement.
  update public.room_players set is_ready = false where room_id = p_room_id;
end $$;

-- The host's settings now travel with the start check.
alter function public.server_room_for_start(uuid, uuid) rename to server_room_players;

create function public.server_room_for_start(p_room_id uuid, p_user_id uuid) returns jsonb
language sql security definer set search_path = '' as $$
  select public.server_room_players(p_room_id, p_user_id)
         || jsonb_build_object('options', (select options from public.rooms where id = p_room_id));
$$;

-- Win rate needs a minimum number of matches to rank.
create function public.get_leaderboard(p_game_id text default null, p_sort text default 'wins', p_min_played integer default 10)
returns table (player_id uuid, username text, avatar_id text, played bigint, wins bigint, losses bigint, draws bigint, win_rate numeric)
language sql stable security definer set search_path = '' as $$
  select p.id, p.username, p.avatar_id,
         sum(s.played), sum(s.wins), sum(s.losses), sum(s.draws),
         round(sum(s.wins)::numeric / nullif(sum(s.played), 0), 3)
    from public.player_statistics s
    join public.profiles p on p.id = s.player_id
   where p_game_id is null or s.game_id = p_game_id
   group by p.id
  having sum(s.played) >= case when p_sort = 'win_rate' then greatest(p_min_played, 1) else 1 end
   order by case when p_sort = 'win_rate' then sum(s.wins)::numeric / nullif(sum(s.played), 0) else sum(s.wins) end desc,
            sum(s.wins) desc, sum(s.played), p.username
   limit 50;
$$;

do $$
declare f text;
begin
  foreach f in array array['public.set_room_options(uuid, jsonb)', 'public.get_leaderboard(text, text, integer)']
  loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
  foreach f in array array['public.server_room_for_start(uuid, uuid)', 'public.server_room_players(uuid, uuid)']
  loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

update public.game_catalog set is_playable = true where id in (
  'chess', 'connect-four', 'checkers', 'battleship', 'tic-tac-toe', 'reversi', 'gomoku', 'mancala', 'dots-and-boxes', 'nim', 'rock-paper-scissors', 'backgammon', 'word-duel', 'mastermind', 'slapjack', 'territory', 'treasure-run', 'shift', 'hex-clash', 'potion-panic', 'lightshift', 'island-wars', 'memory-heist');
